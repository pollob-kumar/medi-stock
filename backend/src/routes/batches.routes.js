import { Router } from "express";
import { Batch, Medicine } from "../models/index.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { asyncHandler, HttpError } from "../utils/httpError.js";
import { daysUntil, isoDate } from "../utils/dates.js";
import { expiryTier } from "../utils/fefo.js";
import { makeId, refreshExpiredBatches } from "../utils/inventory.js";

const router = Router();
router.use(requireAuth, requireRole("ADMIN", "PHARMACIST"));

router.post(
  "/stock-in",
  asyncHandler(async (req, res) => {
    const med = await Medicine.findOne({ id: req.body?.medicineId }).lean();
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

router.get(
  "/",
  asyncHandler(async (req, res) => {
    await refreshExpiredBatches();
    const filter = {};
    if (req.query.medicineId) filter.medicineId = String(req.query.medicineId);
    if (req.query.status) filter.status = String(req.query.status);
    let rows = await Batch.find(filter).sort({ expiryDate: 1 }).lean();
    if (req.query.expiry) {
      const tier = String(req.query.expiry);
      rows = rows.filter((b) => expiryTier(daysUntil(b.expiryDate)) === tier);
    }
    res.json(rows.map(({ _id, ...b }) => b));
  }),
);

router.get(
  "/near-expiry",
  asyncHandler(async (req, res) => {
    await refreshExpiredBatches();
    const within = Number(req.query.days ?? 90);
    const rows = await Batch.find({ status: "ACTIVE", currentQuantity: { $gt: 0 } })
      .sort({ expiryDate: 1 })
      .lean();
    const filtered = rows
      .filter((b) => {
        const d = daysUntil(b.expiryDate);
        return d >= 0 && d <= within;
      })
      .map(({ _id, ...b }) => b);
    res.json(filtered);
  }),
);

router.patch(
  "/:id/status",
  asyncHandler(async (req, res) => {
    const b = await Batch.findOne({ id: req.params.id });
    if (!b) throw new HttpError(404, "Batch not found");
    if (!["ACTIVE", "EXHAUSTED", "EXPIRED", "RETURNED"].includes(req.body?.status)) {
      throw new HttpError(422, "Invalid status");
    }
    b.status = req.body.status;
    await b.save();
    res.json(b.toJSON());
  }),
);

export default router;
