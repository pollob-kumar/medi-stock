import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AppShell, PageHeader } from "@/components/app/AppShell";
import { api } from "@/lib/api";
import { fmtTkShort } from "@/lib/dates";
import { pageHead } from "@/lib/page-head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/matrix")({
  head: () => pageHead("ABC–XYZ matrix", "Medicines classified by revenue share and demand stability."),
  component: () => <AppShell><Matrix /></AppShell>,
});

const advice: Record<string, string> = {
  AX: "Steady earners. Daily control, never stock out.", AY: "High value, seasonal. Stock up before peaks.", AZ: "High value, erratic. Order small, often.",
  BX: "Regular reorder cycle.", BY: "Review monthly.", BZ: "Order on demand.",
  CX: "Low value, predictable. Bulk order.", CY: "Low priority.", CZ: "Dead-stock candidate. Ties up cash and expires.",
};

function Matrix() {
  const [seg, setSeg] = useState<string | null>(null);
  const { data } = useQuery({ queryKey: ["abcxyz"], queryFn: () => api.analytics.abcXyz() });
  const items = (data?.items ?? []).filter((r) => !seg || r.segment === seg).sort((a, b) => b.annualRevenue - a.annualRevenue);
  return (
    <>
      <PageHeader eyebrow="Analytics" title="ABC–XYZ matrix" note="ABC: share of annual revenue (A ≤ 70%, B next 20%, C last 10%). XYZ: weekly demand variation (X ≤ 0.25, Y ≤ 0.5, Z above). After Joniarto & Parung (2021)." />
      <div className="grid gap-8 lg:grid-cols-[420px_1fr]">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs h-fit">
          <div className="grid grid-cols-[28px_repeat(3,1fr)] gap-1.5 text-center">
            <div />{["X steady", "Y variable", "Z erratic"].map((h) => <div key={h} className="eyebrow pb-1">{h}</div>)}
            {(["A", "B", "C"] as const).map((a) => (
              <div key={a} className="contents">
                <div className="num flex items-center justify-center text-sm font-semibold text-slate-700">{a}</div>
                {(["X", "Y", "Z"] as const).map((x) => {
                  const k = a + x; const n = data?.matrix[k] ?? 0;
                  return (
                    <button key={k} onClick={() => setSeg(seg === k ? null : k)} className={cn("aspect-square rounded-lg border p-2.5 text-left transition-colors", k === "AX" ? "border-emerald-300 bg-emerald-50" : k === "CZ" ? "border-critical/40 bg-critical-soft" : "border-slate-200 bg-slate-50/50 hover:bg-slate-100", seg === k && "ring-2 ring-primary")}>
                      <div className="num text-xs font-medium text-slate-500">{k}</div>
                      <div className="num mt-1 text-2xl font-bold text-slate-900">{n}</div>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
          {seg && <p className="mt-4 border-l-2 border-primary pl-3 text-sm text-slate-700"><b className="num text-slate-900">{seg}</b> — {advice[seg]}</p>}
        </div>
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-slate-200 bg-slate-50/80 text-left">{["Medicine", "Segment", "Annual units", "Annual revenue", "CV", "On hand"].map((h) => <th key={h} className="eyebrow px-3 py-2.5">{h}</th>)}</tr></thead>
            <tbody>{items.map((r) => <tr key={r.medicineId} className="border-b border-slate-100"><td className="px-3 py-2.5"><div className="font-medium text-slate-900">{r.brandName}</div><div className="text-xs text-slate-500">{r.genericName}</div></td><td className="num px-3">{r.segment}</td><td className="num px-3">{r.annualUnits.toLocaleString()}</td><td className="num px-3">{fmtTkShort(r.annualRevenue)}</td><td className="num px-3">{r.cv.toFixed(2)}</td><td className="num px-3">{r.stock}</td></tr>)}</tbody>
          </table>
        </div>
      </div>
    </>
  );
}
