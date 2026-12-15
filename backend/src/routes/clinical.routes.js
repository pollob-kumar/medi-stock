import { Router } from "express";
import { Batch, Interaction, Medicine } from "../models/index.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { asyncHandler, HttpError } from "../utils/httpError.js";
import { findDdi } from "../utils/clinical.js";
import { computeStockForMedicine, refreshExpiredBatches } from "../utils/inventory.js";

const router = Router();

export const checkDdiHandler = asyncHandler(async (req, res) => {
  const ids = Array.isArray(req.body?.medicineIds) ? req.body.medicineIds : [];
  if (ids.length < 2) return res.json({ hasInteractions: false, alerts: [] });
  const [meds, interactions] = await Promise.all([
    Medicine.find({ id: { $in: ids } }).lean(),
    Interaction.find().lean(),
  ]);
  const alerts = findDdi(meds, interactions);
  res.json({ hasInteractions: alerts.length > 0, alerts });
});

router.post("/check-ddi", checkDdiHandler);

router.get(
  "/interactions",
  requireAuth,
  requireRole("ADMIN", "PHARMACIST"),
  asyncHandler(async (_req, res) => {
    const rows = await Interaction.find().lean();
    res.json(rows.map(({ _id, ...r }) => r));
  }),
);

router.get(
  "/substitutes",
  asyncHandler(async (req, res) => {
    await refreshExpiredBatches();
    const medicineId = req.query.medicineId ? String(req.query.medicineId) : "";
    const src = medicineId ? await Medicine.findOne({ id: medicineId }).lean() : null;
    const generic = req.query.genericName ? String(req.query.genericName) : src?.genericName;
    const strength = req.query.strength ? String(req.query.strength) : src?.strength;
    if (!generic) throw new HttpError(422, "medicineId or genericName is required");

    const [candidates, batches] = await Promise.all([
      Medicine.find({
        isActive: true,
        genericName: generic,
        ...(strength ? { strength } : {}),
        ...(src ? { id: { $ne: src.id } } : {}),
      }).lean(),
      Batch.find({ status: "ACTIVE" }).lean(),
    ]);

    const subs = candidates
      .map(({ _id, ...m }) => computeStockForMedicine(m, batches))
      .filter((m) => m.totalStock > 0)
      .sort((a, b) => a.unitPrice - b.unitPrice)
      .map((m) => ({
        ...m,
        priceDiff: src ? +(m.unitPrice - src.unitPrice).toFixed(2) : 0,
      }));

    const cleanSrc = src ? computeStockForMedicine((({ _id, ...rest }) => rest)(src), batches) : null;
    res.json({ source: cleanSrc, genericName: generic, strength, substitutes: subs });
  }),
);

export default router;
