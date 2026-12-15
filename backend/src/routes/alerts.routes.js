import { Router } from "express";
import { ResolvedAlert } from "../models/index.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { asyncHandler } from "../utils/httpError.js";
import { buildAlerts } from "../utils/inventory.js";

const router = Router();
router.use(requireAuth, requireRole("ADMIN", "PHARMACIST"));

router.get(
  "/",
  asyncHandler(async (req, res) => {
    let rows = await buildAlerts();
    if (req.query.type) rows = rows.filter((a) => a.alertType === String(req.query.type));
    if (req.query.resolved !== undefined) {
      const want = String(req.query.resolved) === "true";
      rows = rows.filter((a) => a.isResolved === want);
    }
    res.json(rows);
  }),
);

router.patch(
  "/:id/resolve",
  asyncHandler(async (req, res) => {
    await ResolvedAlert.updateOne(
      { alertId: req.params.id },
      { $setOnInsert: { alertId: req.params.id } },
      { upsert: true },
    );
    res.json({ success: true, id: req.params.id });
  }),
);

export default router;
