import { BUSINESS_RULES } from "../config/app.config.js";
import { addDays } from "./dates.js";

export function classifyAbc(items) {
  const { a, b } = BUSINESS_RULES.abcThresholds;
  const sorted = [...items].sort((x, y) => y.revenue - x.revenue);
  const total = sorted.reduce((s, x) => s + x.revenue, 0) || 1;
  let cum = 0;
  const out = {};
  for (const it of sorted) {
    const shareBefore = cum / total;
    out[it.id] = shareBefore < a ? "A" : shareBefore < b ? "B" : "C";
    cum += it.revenue;
  }
  return out;
}

export function classifyXyz(cv) {
  const { x, y } = BUSINESS_RULES.xyzThresholds;
  return cv <= x ? "X" : cv <= y ? "Y" : "Z";
}

export function coefficientOfVariation(values) {
  if (!values.length) return 0;
  const mean = values.reduce((s, v) => s + v, 0) / values.length;
  if (!mean) return 0;
  const variance = values.reduce((s, v) => s + (v - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance) / mean;
}

export function reorderPlan(dailyPredicted, sigmaDaily, leadTimeDays, onHand) {
  const demand30 = dailyPredicted.slice(0, 30).reduce((s, v) => s + v, 0);
  const avgDaily = demand30 / (dailyPredicted.slice(0, 30).length || 1);
  const safetyStock = Math.ceil(1.65 * sigmaDaily * Math.sqrt(Math.max(1, leadTimeDays)));
  const reorderPoint = Math.ceil(avgDaily * leadTimeDays + safetyStock);
  const recommendedQty = Math.max(0, Math.ceil(demand30 + safetyStock - onHand));
  const daysOfCover = avgDaily > 0 ? Math.floor(onHand / avgDaily) : Infinity;
  return {
    avgDaily,
    safetyStock,
    reorderPoint,
    demand30: Math.round(demand30),
    recommendedQty,
    daysOfCover,
  };
}

function rng(seed) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

const baseDaily = {
  m1: 38, m2: 22, m3: 12, m4: 55, m5: 20, m6: 9, m7: 2.2, m8: 1.6, m9: 6, m10: 3.5,
  m11: 4, m12: 1.2, m13: 14, m14: 1.5, m15: 5, m16: 0.4, m17: 9, m18: 14, m19: 2.5,
  m20: 0.5, m21: 3.2, m22: 2.8, m23: 1.4, m24: 2.0,
};
const seasonal = new Set(["m1", "m2", "m3", "m4", "m17", "m18", "m19", "m9", "m10"]);
const erratic = new Set(["m16", "m20", "m12", "m14"]);

export function salesHistory(medicineId, days = 180) {
  const r = rng(medicineId.split("").reduce((s, c) => s + c.charCodeAt(0) * 31, 7));
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = addDays(-i);
    const month = d.getMonth();
    let level = baseDaily[medicineId] ?? 2;
    if (seasonal.has(medicineId)) {
      const flu = month === 11 || month <= 1 ? 1.7 : month >= 5 && month <= 8 ? 1.35 : 0.85;
      level *= flu;
    }
    const noise = erratic.has(medicineId) ? (r() < 0.55 ? 0 : r() * 3.2) : 0.82 + r() * 0.36;
    out.push(Math.max(0, Math.round(level * noise)));
  }
  return out;
}
