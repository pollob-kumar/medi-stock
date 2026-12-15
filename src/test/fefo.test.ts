import { describe, expect, it } from "vitest";
import { allocateFefo, expiryTier } from "@/lib/fefo";
import { classifyXyz } from "@/lib/analytics";
import type { Batch } from "@/lib/types";

const now = new Date("2026-11-20T00:00:00");
const b = (id: string, exp: string, qty: number): Batch => ({ id, medicineId: "m", batchNumber: id, mfgDate: "2025-01-01", expiryDate: exp, purchaseDate: "2025-01-01", supplierId: "s", initialQuantity: qty, currentQuantity: qty, purchaseUnitPrice: 1, sellingPrice: 2, shelfLocation: "", status: "ACTIVE" });

describe("FEFO", () => {
  it("takes the earliest-expiring batch first and splits across batches", () => {
    const r = allocateFefo([b("late", "2027-06-01", 50), b("early", "2026-12-10", 5)], "m", 8, now);
    expect(r.allocated.map((a) => [a.batchId, a.quantity])).toEqual([["early", 5], ["late", 3]]);
  });
  it("never sells expired stock", () => {
    const r = allocateFefo([b("old", "2026-11-01", 100)], "m", 3, now);
    expect(r.shortfall).toBe(3);
  });
  it("expiry tiers: 30 / 60 / 90 days", () => {
    expect([expiryTier(-1), expiryTier(30), expiryTier(31), expiryTier(60), expiryTier(90), expiryTier(91)]).toEqual(["EXPIRED", "D30", "D60", "D60", "D90", "HEALTHY"]);
  });
  it("XYZ thresholds", () => { expect([classifyXyz(0.25), classifyXyz(0.5), classifyXyz(0.51)]).toEqual(["X", "Y", "Z"]); });
});
