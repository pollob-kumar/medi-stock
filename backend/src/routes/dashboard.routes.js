import { Router } from "express";
import { Batch, Medicine, Sale } from "../models/index.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { asyncHandler } from "../utils/httpError.js";
import { addDays, daysUntil, isoDate } from "../utils/dates.js";
import { expiryTier } from "../utils/fefo.js";
import { computeStockForMedicine, getSettingsDoc, refreshExpiredBatches } from "../utils/inventory.js";

const router = Router();
router.use(requireAuth, requireRole("ADMIN", "PHARMACIST"));

router.get(
  "/summary",
  asyncHandler(async (_req, res) => {
    await refreshExpiredBatches();
    const [medicines, batches, sales, settings] = await Promise.all([
      Medicine.find({ isActive: true }).lean(),
      Batch.find().lean(),
      Sale.find().lean(),
      getSettingsDoc(),
    ]);

    const meds = medicines.map((m) => computeStockForMedicine(m, batches));
    const active = batches.filter((b) => b.status === "ACTIVE");
    const inventoryValue = active.reduce((s, b) => s + b.currentQuantity * b.purchaseUnitPrice, 0);
    const near = active.filter((b) => {
      const d = daysUntil(b.expiryDate);
      return d >= 0 && d <= 90;
    });

    const today = isoDate(new Date());
    const todays = sales.filter((s) => s.createdAt.slice(0, 10) === today);
    const radar = { D30: { count: 0, value: 0 }, D60: { count: 0, value: 0 }, D90: { count: 0, value: 0 }, EXPIRED: { count: 0, value: 0 } };
    for (const b of batches) {
      if (b.currentQuantity <= 0 || b.status === "RETURNED") continue;
      const t = expiryTier(daysUntil(b.expiryDate));
      if (t !== "HEALTHY") {
        radar[t].count++;
        radar[t].value += b.currentQuantity * b.purchaseUnitPrice;
      }
    }

    const salesTrend = Array.from({ length: 7 }, (_, i) => {
      const d = isoDate(addDays(i - 6));
      const ss = sales.filter((s) => s.createdAt.slice(0, 10) === d);
      return { date: d, revenue: +ss.reduce((s, x) => s + x.netPayable, 0).toFixed(2), invoices: ss.length };
    });

    const tally = {};
    for (const s of sales) {
      for (const it of s.items) tally[it.brandName] = (tally[it.brandName] ?? 0) + it.quantity;
    }
    const topSelling = Object.entries(tally)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([brandName, units]) => ({ brandName, units }));

    res.json({
      inventoryValue: +inventoryValue.toFixed(2),
      valueAtRisk: +near.reduce((s, b) => s + b.currentQuantity * b.purchaseUnitPrice, 0).toFixed(2),
      lowStockCount: meds.filter((m) => m.totalStock <= m.reorderLevel * (settings.lowStockMultiplier ?? 1)).length,
      totalMedicines: meds.length,
      todaySales: +todays.reduce((s, x) => s + x.netPayable, 0).toFixed(2),
      todayInvoices: todays.length,
      expiryRadar: radar,
      salesTrend,
      topSelling,
    });
  }),
);

export default router;
