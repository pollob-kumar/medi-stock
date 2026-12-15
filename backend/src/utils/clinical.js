export const components = (generic) =>
  String(generic || "")
    .split("+")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

export function findDdi(meds, interactions) {
  const hits = [];
  for (let i = 0; i < meds.length; i++) {
    for (let j = i + 1; j < meds.length; j++) {
      const a = components(meds[i].genericName);
      const b = components(meds[j].genericName);
      for (const r of interactions) {
        const x = r.drugA.toLowerCase();
        const y = r.drugB.toLowerCase();
        if ((a.includes(x) && b.includes(y)) || (a.includes(y) && b.includes(x))) {
          hits.push({
            id: r.id,
            drugA: r.drugA,
            drugB: r.drugB,
            severity: r.severity,
            mechanism: r.mechanism,
            clinicalRisk: r.clinicalRisk,
            recommendation: r.recommendation,
            medicineA: meds[i].brandName,
            medicineB: meds[j].brandName,
          });
        }
      }
    }
  }
  return hits;
}
