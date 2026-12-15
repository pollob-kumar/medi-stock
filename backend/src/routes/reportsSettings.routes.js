import { Router } from "express";
import { Settings } from "../models/index.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { asyncHandler } from "../utils/httpError.js";
import { buildAlerts, getSettingsDoc } from "../utils/inventory.js";

const router = Router();
router.use(requireAuth, requireRole("ADMIN", "PHARMACIST"));

router.get(
  "/inventory/expiry-alerts",
  asyncHandler(async (req, res) => {
    const tier = req.query.tier ? String(req.query.tier) : "";
    const all = await buildAlerts();
    res.json(all.filter((a) => a.alertType !== "LOW_STOCK" && (!tier || a.alertType === tier)));
  }),
);

router.get(
  "/reports/expiry",
  asyncHandler(async (req, res) => {
    const within = Number(req.query.days ?? 90);
    const all = await buildAlerts();
    res.json(all.filter((a) => a.alertType !== "LOW_STOCK" && a.daysRemaining <= within));
  }),
);

router.get(
  "/settings",
  asyncHandler(async (_req, res) => {
    res.json(await getSettingsDoc());
  }),
);

router.put(
  "/settings",
  requireRole("ADMIN"),
  asyncHandler(async (req, res) => {
    const { _id, key, ...updates } = req.body ?? {};
    const updated = await Settings.findOneAndUpdate(
      { key: "default" },
      { $set: updates },
      { new: true, upsert: true },
    ).lean();
    delete updated._id;
    delete updated.key;
    res.json(updated);
  }),
);

export default router;
