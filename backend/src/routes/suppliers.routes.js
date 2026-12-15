import { Router } from "express";
import { Supplier } from "../models/index.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { asyncHandler, HttpError } from "../utils/httpError.js";
import { makeId } from "../utils/inventory.js";

const router = Router();
router.use(requireAuth, requireRole("ADMIN", "PHARMACIST"));

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const rows = await Supplier.find().lean();
    res.json(rows.map(({ _id, ...s }) => s));
  }),
);

router.post(
  "/",
  requireRole("ADMIN"),
  asyncHandler(async (req, res) => {
    if (!req.body?.name) throw new HttpError(422, "name is required");
    const created = await Supplier.create({
      id: makeId("s"),
      name: req.body.name,
      contactPerson: req.body.contactPerson ?? "",
      phone: req.body.phone ?? "",
      email: req.body.email,
      address: req.body.address ?? "",
      leadTimeDays: Number(req.body.leadTimeDays ?? 5),
    });
    res.status(201).json(created.toJSON());
  }),
);

router.put(
  "/:id",
  requireRole("ADMIN"),
  asyncHandler(async (req, res) => {
    const sup = await Supplier.findOne({ id: req.params.id });
    if (!sup) throw new HttpError(404, "Supplier not found");
    const { id: _ignored, _id, ...updates } = req.body ?? {};
    Object.assign(sup, updates);
    await sup.save();
    res.json(sup.toJSON());
  }),
);

export default router;
