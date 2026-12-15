export type AbcClass = "A" | "B" | "C";
export type XyzClass = "X" | "Y" | "Z";

/** ABC by cumulative annual revenue share: A up to 70%, B up to 90%, C rest (Joniarto & Parung, 2021). */
export function classifyAbc(items: { id: string; revenue: number }[]): Record<string, AbcClass> {
  const total = items.reduce((s, i) => s + i.revenue, 0) || 1;
  const sorted = [...items].sort((a, b) => b.revenue - a.revenue);
  const out: Record<string, AbcClass> = {};
  let cum = 0;
  for (const i of sorted) {
    const before = cum / total;
    cum += i.revenue;
    out[i.id] = before < 0.7 ? "A" : before < 0.9 ? "B" : "C";
  }
  return out;
}

export function coefficientOfVariation(series: number[]) {
  const n = series.length || 1;
  const mean = series.reduce((s, v) => s + v, 0) / n;
  if (mean === 0) return Infinity;
  const variance = series.reduce((s, v) => s + (v - mean) ** 2, 0) / n;
  return Math.sqrt(variance) / mean;
}

/** XYZ by demand coefficient of variation: X <= 0.25, Y <= 0.5, Z above. */
export function classifyXyz(cv: number): XyzClass {
  if (cv <= 0.25) return "X";
  if (cv <= 0.5) return "Y";
  return "Z";
}

/** Safety stock = z * sigma_daily * sqrt(leadTime); reorder point = avgDaily * leadTime + safety stock. */
export function reorderPlan(dailyForecast: number[], sigmaDaily: number, leadTimeDays: number, onHand: number, z = 1.65) {
  const avg = dailyForecast.reduce((s, v) => s + v, 0) / (dailyForecast.length || 1);
  const safetyStock = Math.ceil(z * sigmaDaily * Math.sqrt(leadTimeDays));
  const reorderPoint = Math.ceil(avg * leadTimeDays + safetyStock);
  const demand30 = Math.ceil(dailyForecast.slice(0, 30).reduce((s, v) => s + v, 0));
  const recommendedQty = Math.max(0, demand30 + safetyStock - onHand);
  const daysOfCover = avg > 0 ? Math.floor(onHand / avg) : Infinity;
  return { avgDaily: avg, safetyStock, reorderPoint, demand30, recommendedQty, daysOfCover };
}
