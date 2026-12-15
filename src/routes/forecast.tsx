import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Area, Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis, BarChart } from "recharts";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/app/AppShell";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { api } from "@/lib/api";
import { fmtTk } from "@/lib/dates";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/forecast")({
  head: () => pageHead("Demand & reorder", "30-day demand forecast, safety stock and purchase order drafts."),
  component: () => <AppShell><Forecast /></AppShell>,
});
const tick = { fontSize: 11, fill: "var(--color-muted-foreground)" };

function Forecast() {
  const qc = useQueryClient();
  const meds = useQuery({ queryKey: ["medicines", {}], queryFn: () => api.medicines.list() });
  const [mid, setMid] = useState("m1");
  const f = useQuery({ queryKey: ["forecast", mid], queryFn: () => api.analytics.forecast(mid) });
  const sugg = useQuery({ queryKey: ["reorder"], queryFn: api.forecasts.reorderSuggestions });
  const metrics = useQuery({ queryKey: ["metrics"], queryFn: api.forecasts.metrics });
  const pos = useQuery({ queryKey: ["pos"], queryFn: api.purchaseOrders.list });
  const [pick, setPick] = useState<string[] | null>(null);
  const chosen = pick ?? sugg.data?.map((s) => s.medicineId) ?? [];
  const createPo = useMutation({ mutationFn: () => api.purchaseOrders.create((sugg.data ?? []).filter((s) => chosen.includes(s.medicineId)).map((s) => ({ medicineId: s.medicineId, quantity: s.recommendedQty }))), onSuccess: (r) => { qc.invalidateQueries({ queryKey: ["pos"] }); toast.success(`${r.purchaseOrders.length} purchase order draft(s) created`); } });
  const send = useMutation({ mutationFn: (id: string) => api.purchaseOrders.setStatus(id, "SENT"), onSuccess: () => qc.invalidateQueries({ queryKey: ["pos"] }) });

  return (
    <>
      <PageHeader eyebrow="Analytics" title="Demand & reorder" note="Seasonal-trend forecast with 80% band. After Fourkiotis & Tsadiras (2024).">
        <select className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-primary" value={mid} onChange={(e) => setMid(e.target.value)}>{meds.data?.data.map((m) => <option key={m.id} value={m.id}>{m.brandName}</option>)}</select>
      </PageHeader>
      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"><div className="eyebrow mb-2">Last 6 months · units sold</div><div className="h-48"><ResponsiveContainer><BarChart data={f.data?.history ?? []}><CartesianGrid vertical={false} stroke="var(--color-border)" /><XAxis dataKey="month" tick={tick} axisLine={false} tickLine={false} /><YAxis tick={tick} axisLine={false} tickLine={false} width={40} /><Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} /><Bar dataKey="units" fill="var(--color-chart-4)" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div></div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"><div className="eyebrow mb-2">Next 30 days · predicted daily units</div><div className="h-64"><ResponsiveContainer><ComposedChart data={f.data?.daily ?? []}><CartesianGrid vertical={false} stroke="var(--color-border)" /><XAxis dataKey="date" tick={tick} tickFormatter={(d: string) => d.slice(5)} axisLine={false} tickLine={false} /><YAxis tick={tick} axisLine={false} tickLine={false} width={40} /><Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} /><Area dataKey="upper" stroke="none" fill="var(--color-accent)" /><Area dataKey="lower" stroke="none" fill="var(--color-card)" /><Line dataKey="predicted" stroke="var(--color-primary)" strokeWidth={2} dot={false} /></ComposedChart></ResponsiveContainer></div></div>
        </div>
        <aside className="h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="eyebrow">Smart reorder · {f.data?.brandName}</div>
          <dl className="num mt-4 space-y-2 text-sm">
            {f.data && ([["On hand", f.data.onHand], ["Avg daily demand", f.data.avgDaily], ["Days of cover", Number.isFinite(f.data.daysOfCover) ? f.data.daysOfCover : "∞"], ["Supplier lead time", `${f.data.leadTimeDays} d`], ["Safety stock", f.data.safetyStock], ["Reorder point", f.data.reorderPoint], ["30-day demand", f.data.demand30]] as const).map(([k, v]) => <div key={k} className="flex justify-between"><dt className="text-slate-500">{k}</dt><dd className="font-medium text-slate-900">{v}</dd></div>)}
            <div className="flex justify-between border-t border-slate-200 pt-2.5 text-base font-bold text-slate-900"><dt>Order now</dt><dd className="text-primary">{f.data?.recommendedQty ?? "—"} u</dd></div>
          </dl>
          {metrics.data && <div className="num mt-5 border-t border-slate-100 pt-3 text-xs text-slate-500">{metrics.data.evaluatedOn}<br />{String(metrics.data.baseline["model"])}: MAPE {String(metrics.data.baseline["MAPE"])}%<br />{String(metrics.data.candidate["model"])}: MAPE {String(metrics.data.candidate["MAPE"])}%</div>}
        </aside>
      </div>

      <section className="mt-8 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-3 flex items-baseline justify-between border-b border-slate-100 pb-2.5"><h2 className="font-display text-lg font-bold text-slate-900">Reorder suggestions</h2><Button size="sm" disabled={!chosen.length || createPo.isPending} onClick={() => createPo.mutate()}>Generate purchase order</Button></div>
        <table className="w-full text-sm"><tbody>
          {sugg.data?.map((s) => <tr key={s.medicineId} className="border-b border-slate-100"><td className="w-8 py-2.5"><Checkbox checked={chosen.includes(s.medicineId)} onCheckedChange={(v) => setPick(v ? [...chosen, s.medicineId] : chosen.filter((x) => x !== s.medicineId))} /></td><td className="font-medium text-slate-900">{s.brandName}</td><td className="num text-slate-500">{s.onHand} on hand · {Number.isFinite(s.daysOfCover) ? s.daysOfCover : "∞"}d cover</td><td className="num text-right font-semibold text-primary">{s.recommendedQty} u</td></tr>)}
        </tbody></table>
      </section>

      {!!pos.data?.length && <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-xs"><h2 className="mb-2 border-b border-slate-100 pb-2 font-display text-lg font-bold text-slate-900">Purchase orders</h2>
        {pos.data.map((p) => <div key={p.id} className="flex items-center gap-4 border-b border-slate-100 py-2.5 text-sm"><span className="num w-44">{p.poNumber}</span><span className="flex-1">{p.supplierName} · {p.items.length} items</span><span className="num font-semibold">{fmtTk(p.total)}</span><span className="num w-16 text-xs">{p.status}</span>{p.status === "DRAFT" && <button className="font-medium text-primary hover:underline" onClick={() => send.mutate(p.id)}>Mark sent</button>}</div>)}
      </section>}
    </>
  );
}
