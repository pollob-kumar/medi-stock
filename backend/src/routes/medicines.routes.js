import { Router } from "express";
import { Batch, Medicine } from "../models/index.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { asyncHandler, HttpError } from "../utils/httpError.js";
import { daysUntil, isoDate } from "../utils/dates.js";
import { computeStockForMedicine, makeId, refreshExpiredBatches } from "../utils/inventory.js";

const router = Router();
router.use(requireAuth, requireRole("ADMIN", "PHARMACIST"));

router.get(
  "/",
  asyncHandler(async (req, res) => {
    await refreshExpiredBatches();
    const q = String(req.query.q ?? "").toLowerCase();
    const cat = req.query.category ? String(req.query.category) : "";
    const mf = req.query.manufacturer ? String(req.query.manufacturer) : "";
    const stock = req.query.stock ? String(req.query.stock) : "";
    const page = Math.max(1, Number(req.query.page ?? 1));
    const limit = Math.max(1, Number(req.query.limit ?? 100));

    const [medicines, batches] = await Promise.all([
      Medicine.find({ isActive: true }).lean(),
      Batch.find({ status: "ACTIVE" }).lean(),
    ]);

    let rows = medicines.map((m) => {
      const clean = { ...m };
      delete clean._id;
      return computeStockForMedicine(clean, batches);
    });
    if (q) {
      rows = rows.filter(
        (m) =>
          m.brandName.toLowerCase().includes(q) ||
          m.genericName.toLowerCase().includes(q) ||
          String(m.barcode).includes(q),
      );
    }
    if (cat) rows = rows.filter((m) => m.category === cat);
    if (mf) rows = rows.filter((m) => m.manufacturer === mf);
    if (stock === "out") rows = rows.filter((m) => m.totalStock === 0);
    if (stock === "low") rows = rows.filter((m) => m.totalStock > 0 && m.totalStock <= m.reorderLevel);

    res.json({ data: rows.slice((page - 1) * limit, page * limit), total: rows.length, page, limit });
  }),
);

router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const med = await Medicine.findOne({ id: req.params.id }).lean();
    if (!med) throw new HttpError(404, "Medicine not found");
    delete med._id;
    const batches = await Batch.find({ medicineId: med.id }).lean();
    res.json({
      ...computeStockForMedicine(med, batches),
      batches: batches.map(({ _id, ...b }) => b),
    });
  }),
);

router.post(
  "/",
  requireRole("ADMIN"),
  asyncHandler(async (req, res) => {
    const { brandName, genericName } = req.body ?? {};
    if (!brandName || !genericName) throw new HttpError(422, "brandName and genericName are required");
    const created = await Medicine.create({
      id: makeId("m"),
      brandName,
      genericName,
      category: req.body.category ?? "Tablet",
      strength: req.body.strength ?? "",
      manufacturer: req.body.manufacturer ?? "",
      reorderLevel: Number(req.body.reorderLevel ?? 50),
      unitPrice: Number(req.body.unitPrice ?? 0),
      purchasePrice: Number(req.body.purchasePrice ?? 0),
      barcode: req.body.barcode || String(Date.now()).slice(-13),
      shelfLocation: req.body.shelfLocation ?? "",
      isActive: true,
      packSize: req.body.packSize,
      discountPercent: Number(req.body.discountPercent ?? 0),
      requiresPrescription: !!req.body.requiresPrescription,
    });
    res.status(201).json(computeStockForMedicine(created.toJSON(), []));
  }),
);

router.put(
  "/:id",
  requireRole("ADMIN"),
  asyncHandler(async (req, res) => {
    const med = await Medicine.findOne({ id: req.params.id });
    if (!med) throw new HttpError(404, "Medicine not found");
    const { id: _ignored, _id, ...updates } = req.body ?? {};
    Object.assign(med, updates);
    await med.save();
    const batches = await Batch.find({ medicineId: med.id, status: "ACTIVE" }).lean();
    res.json(computeStockForMedicine(med.toJSON(), batches));
  }),
);

router.delete(
  "/:id",
  requireRole("ADMIN"),
  asyncHandler(async (req, res) => {
    const med = await Medicine.findOne({ id: req.params.id });
    if (!med) throw new HttpError(404, "Medicine not found");
    med.isActive = false;
    await med.save();
    res.json({ success: true });
  }),
);

router.get(
  "/:id/batches",
  asyncHandler(async (req, res) => {
    const batches = await Batch.find({ medicineId: req.params.id }).sort({ expiryDate: 1 }).lean();
    res.json(batches.map(({ _id, ...b }) => b));
  }),
);

router.post(
  "/:id/batches",
  asyncHandler(async (req, res) => {
    const med = await Medicine.findOne({ id: req.params.id }).lean();
    if (!med) throw new HttpError(404, "Medicine not found");
    const { batchNumber, expiryDate, quantity } = req.body ?? {};
    if (!batchNumber || !expiryDate || !(Number(quantity) > 0)) {
      throw new HttpError(422, "batchNumber, expiryDate and quantity > 0 are required");
    }
    if (daysUntil(expiryDate) < 0) throw new HttpError(422, "Cannot receive an already expired batch");
    const created = await Batch.create({
      id: makeId("b"),
      medicineId: med.id,
      batchNumber,
      mfgDate: req.body.mfgDate ?? isoDate(new Date()),
      expiryDate: String(expiryDate).slice(0, 10),
      purchaseDate: isoDate(new Date()),
      supplierId: req.body.supplierId ?? "",
      initialQuantity: Number(quantity),
      currentQuantity: Number(quantity),
      purchaseUnitPrice: Number(req.body.purchaseUnitPrice ?? med.purchasePrice),
      sellingPrice: Number(req.body.sellingPrice ?? med.unitPrice),
      shelfLocation: req.body.shelfLocation ?? med.shelfLocation,
      status: "ACTIVE",
    });
    res.status(201).json(created.toJSON());
  }),
);

export default router;
