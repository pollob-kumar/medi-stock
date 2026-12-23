import { Router } from "express";
import { BUSINESS_RULES } from "../config/app.config.js";
import { Batch, Interaction, Medicine, Sale } from "../models/index.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { asyncHandler, HttpError } from "../utils/httpError.js";
import { findDdi } from "../utils/clinical.js";
import { isoDate } from "../utils/dates.js";
import { allocateFefo, allocateFromBatch } from "../utils/fefo.js";
import { getSettingsDoc, makeId, refreshExpiredBatches } from "../utils/inventory.js";

const router = Router();
router.use(requireAuth, requireRole("ADMIN", "PHARMACIST"));

router.post(
  "/allocate-batches",
  asyncHandler(async (req, res) => {
    await refreshExpiredBatches();
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    const batches = await Batch.find({ status: "ACTIVE" }).lean();
    const allocations = items.map((i) =>
      i.preferredBatchId
        ? allocateFromBatch(batches, i.medicineId, Number(i.requestedQuantity), i.preferredBatchId)
        : allocateFefo(batches, i.medicineId, Number(i.requestedQuantity)),
    );
    res.json({ allocations });
  }),
);

router.post(
  "/checkout",
  asyncHandler(async (req, res) => {
    await refreshExpiredBatches();
    const reqItems = Array.isArray(req.body?.items) ? req.body.items : [];
    if (!reqItems.length) throw new HttpError(422, "Cart is empty");

    const [medicines, batches, interactions, settings] = await Promise.all([
      Medicine.find().lean(),
      Batch.find({ status: "ACTIVE" }).lean(),
      Interaction.find().lean(),
      getSettingsDoc(),
    ]);

    const medMap = Object.fromEntries(medicines.map((m) => [m.id, m]));
    const batchMap = Object.fromEntries(batches.map((b) => [b.id, b]));
    const items = [];
    const batchUpdates = [];

    for (const it of reqItems) {
      const m = medMap[it.medicineId];
      if (!m) throw new HttpError(404, `Medicine ${it.medicineId} not found`);
      const alloc = it.preferredBatchId
        ? allocateFromBatch(batches, m.id, Number(it.requestedQuantity), it.preferredBatchId)
        : allocateFefo(batches, m.id, Number(it.requestedQuantity));
      if (alloc.shortfall > 0) {
        throw new HttpError(409, `Insufficient stock for ${m.brandName} (short by ${alloc.shortfall})`);
      }
      for (const a of alloc.allocated) {
        const b = batchMap[a.batchId];
        b.currentQuantity -= a.quantity;
        if (b.currentQuantity <= 0) b.status = "EXHAUSTED";
        batchUpdates.push({ id: b.id, currentQuantity: b.currentQuantity, status: b.status });
        items.push({
          medicineId: m.id,
          brandName: m.brandName,
          batchId: b.id,
          batchNumber: b.batchNumber,
          expiryDate: b.expiryDate,
          quantity: a.quantity,
          unitPrice: b.sellingPrice,
          subtotal: +(a.quantity * b.sellingPrice).toFixed(2),
        });
      }
    }

    const orderedMeds = reqItems.map((i) => medMap[i.medicineId]).filter(Boolean);
    const hits = findDdi(orderedMeds, interactions);
    if (hits.length && !req.body?.ddiWarningAcknowledged) {
      throw new HttpError(409, "Drug interaction must be acknowledged by the pharmacist");
    }

    await Promise.all(
      batchUpdates.map((u) =>
        Batch.updateOne({ id: u.id }, { $set: { currentQuantity: u.currentQuantity, status: u.status } }),
      ),
    );

    const total = +items.reduce((s, x) => s + x.subtotal, 0).toFixed(2);
    const vat = +(total * ((settings.vatRate ?? 0) / 100)).toFixed(2);
    const discount = Number(req.body?.discount ?? 0);
    const now = new Date();
    const ymd = isoDate(now).replace(/-/g, "");
    const invPrefix = `${BUSINESS_RULES.invoicePrefix}${ymd}-`;
    const count = (await Sale.countDocuments({ invoiceNumber: { $regex: `^${invPrefix}` } })) + 1;

    const sale = await Sale.create({
      id: makeId("sale"),
      invoiceNumber: `${invPrefix}${String(count).padStart(3, "0")}`,
      pharmacistId: req.user.id,
      pharmacistName: req.user.name,
      customerName: req.body?.customerName || undefined,
      customerPhone: req.body?.customerPhone || undefined,
      items,
      totalAmount: total,
      vat,
      discount,
      netPayable: +(total + vat - discount).toFixed(2),
      paymentMethod: req.body?.paymentMethod ?? "CASH",
      prescriptionScanned: !!req.body?.prescriptionScanned,
      ddiWarningAcknowledged: !!req.body?.ddiWarningAcknowledged,
      createdAt: now.toISOString(),
    });

    res.status(201).json({ success: true, sale: sale.toJSON() });
  }),
);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const q = String(req.query.q ?? "").toLowerCase();
    const pm = req.query.paymentMethod ? String(req.query.paymentMethod) : "";
    const from = req.query.from ? String(req.query.from) : "";
    const to = req.query.to ? String(req.query.to) : "";

    let rows = await Sale.find().sort({ createdAt: -1 }).lean();
    if (q) {
      rows = rows.filter(
        (s) =>
          s.invoiceNumber.toLowerCase().includes(q) ||
          (s.customerName ?? "").toLowerCase().includes(q) ||
          (s.customerPhone ?? "").includes(q),
      );
    }
    if (pm) rows = rows.filter((s) => s.paymentMethod === pm);
    if (from) rows = rows.filter((s) => s.createdAt.slice(0, 10) >= from);
    if (to) rows = rows.filter((s) => s.createdAt.slice(0, 10) <= to);

    const clean = rows.map(({ _id, ...s }) => s);
    res.json({ data: clean, total: clean.length, page: 1, limit: clean.length });
  }),
);

const getInvoice = asyncHandler(async (req, res) => {
  const key = req.params.id;
  const sale = await Sale.findOne({ $or: [{ id: key }, { invoiceNumber: key }] }).lean();
  if (!sale) throw new HttpError(404, "Invoice not found");
  delete sale._id;
  const pharmacy = await getSettingsDoc();
  res.json({ sale, pharmacy });
});

router.get("/invoices/:id", getInvoice);
router.get("/:id", getInvoice);

export default router;
