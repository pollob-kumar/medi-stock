import { Router } from "express";
import { BUSINESS_RULES } from "../config/app.config.js";
import { Batch, Medicine, PurchaseOrder, Supplier } from "../models/index.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { asyncHandler, HttpError } from "../utils/httpError.js";
import { isoDate } from "../utils/dates.js";
import { makeId } from "../utils/inventory.js";

const router = Router();
router.use(requireAuth, requireRole("ADMIN", "PHARMACIST"));

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const rows = await PurchaseOrder.find().sort({ createdAt: -1 }).lean();
    res.json(rows.map(({ _id, ...p }) => p));
  }),
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    if (!items.length) throw new HttpError(422, "items are required");

    const [medicines, batches, suppliers] = await Promise.all([
      Medicine.find().lean(),
      Batch.find().lean(),
      Supplier.find().lean(),
    ]);
    const medMap = Object.fromEntries(medicines.map((m) => [m.id, m]));
    const supMap = Object.fromEntries(suppliers.map((s) => [s.id, s]));

    const bySupplier = {};
    for (const it of items) {
      const m = medMap[it.medicineId];
      if (!m) continue;
      const sid = req.body.supplierId || batches.find((b) => b.medicineId === m.id)?.supplierId || "s1";
      (bySupplier[sid] ??= []).push({
        medicineId: m.id,
        brandName: m.brandName,
        quantity: Number(it.quantity),
        unitCost: m.purchasePrice,
      });
    }

    const baseCount = await PurchaseOrder.countDocuments();
    const ymd = isoDate(new Date()).replace(/-/g, "");
    let idx = 0;
    const created = [];
    for (const [sid, its] of Object.entries(bySupplier)) {
      idx += 1;
      const po = await PurchaseOrder.create({
        id: makeId("po"),
        poNumber: `${BUSINESS_RULES.poPrefix}${ymd}-${1000 + baseCount + idx}`,
        supplierId: sid,
        supplierName: supMap[sid]?.name ?? "",
        status: "DRAFT",
        items: its,
        total: +its.reduce((s, x) => s + x.quantity * x.unitCost, 0).toFixed(2),
        createdAt: new Date().toISOString(),
      });
      created.push(po.toJSON());
    }

    res.status(201).json({ success: true, purchaseOrders: created });
  }),
);

router.patch(
  "/:id",
  requireRole("ADMIN"),
  asyncHandler(async (req, res) => {
    const po = await PurchaseOrder.findOne({ id: req.params.id });
    if (!po) throw new HttpError(404, "PO not found");
    if (req.body?.status) po.status = req.body.status;
    await po.save();
    res.json(po.toJSON());
  }),
);

export default router;
