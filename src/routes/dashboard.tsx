import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowUpRight, Download } from "lucide-react";
import { AppShell, PageHeader } from "@/components/app/AppShell";
import { Stat, ExpiryBadge } from "@/components/app/Expiry";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { fmtTkShort, fmtTk, fmtDate } from "@/lib/dates";
import { downloadCsv } from "@/lib/csv";
import { pageHead } from "@/lib/page-head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/dashboard")({
  head: () => pageHead("Overview", "Stock value, expiry exposure and today's counter sales at a glance."),
  component: () => <AppShell><Dashboard /></AppShell>,
});

const tiers = [
  { key: "EXPIRED", alert: "EXPIRED", label: "Expired on shelf", cls: "border-critical bg-critical text-primary-foreground" },
  { key: "D30", alert: "EXPIRY_30_DAYS", label: "Within 30 days", cls: "border-critical/50 bg-critical-soft text-critical" },
  { key: "D60", alert: "EXPIRY_60_DAYS", label: "31 – 60 days", cls: "border-warning/50 bg-warning-soft text-warning" },
  { key: "D90", alert: "EXPIRY_90_DAYS", label: "61 – 90 days", cls: "border-notice bg-notice-soft text-foreground" },
] as const;

function Dashboard() {
  const { data } = useQuery({ queryKey: ["dashboard"], queryFn: api.dashboard.summary });
  const near = useQuery({ queryKey: ["batches", "near"], queryFn: () => api.batches.nearExpiry(30) });
  const meds = useQuery({ queryKey: ["medicines", {}], queryFn: () => api.medicines.list() });
  const exportReport = async () => { const rows = await api.reports.expiry(90); downloadCsv(`expiry-report-${new Date().toISOString().slice(0, 10)}.csv`, rows.map((r) => ({ medicine: r.brandName, batch: r.batchNumber, supplier: r.supplierName, days_remaining: r.daysRemaining, quantity: r.quantity, value_at_risk: r.valueAtRisk }))); };
  const medName = (id: string) => meds.data?.data.find((m) => m.id === id)?.brandName ?? id;

  return (
    <>
      <PageHeader eyebrow={new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })} title="Overview">
        <Button asChild><Link to="/pos">New sale</Link></Button>
        <Button variant="outline" asChild><Link to="/orders-queue">Online orders</Link></Button>
        <Button variant="outline" asChild><Link to="/batches" search={{ new: true }}>Receive batch</Link></Button>
        <Button variant="outline" asChild><Link to="/pos" search={{ ddi: true }}>Interaction check</Link></Button>
        <Button variant="ghost" onClick={exportReport}><Download className="mr-1.5 h-4 w-4" />Expiry report</Button>
      </PageHeader>

      <section className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="Inventory at cost" value={data ? fmtTkShort(data.inventoryValue) : "—"} sub={data ? `${data.totalMedicines} active medicines` : undefined} />
        <Stat label="Value at risk · 90d" value={data ? fmtTkShort(data.valueAtRisk) : "—"} tone="warning" sub="Batches nearing expiry" />
        <Stat label="Below reorder level" value={data ? String(data.lowStockCount) : "—"} tone={data && data.lowStockCount > 0 ? "critical" : undefined} sub="Medicines to restock" />
        <Stat label="Today's sales" value={data ? fmtTkShort(data.todaySales) : "—"} sub={data ? `${data.todayInvoices} invoices` : undefined} />
      </section>

      <section className="mt-8">
        <div className="mb-3 flex items-baseline justify-between"><h2 className="font-display text-lg font-bold text-slate-900">Expiry radar</h2><Link to="/alerts" search={{}} className="text-sm font-medium text-primary hover:underline">All alerts</Link></div>
        <div className="grid gap-3 md:grid-cols-4">
          {tiers.map((t) => {
            const v = data?.expiryRadar[t.key];
            return (
              <Link key={t.key} to="/alerts" search={{ type: t.alert }} className={cn("group rounded-xl border p-4 shadow-xs transition-transform hover:-translate-y-0.5", t.cls)}>
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider"><span>{t.label}</span><ArrowUpRight className="h-3.5 w-3.5 opacity-60 group-hover:opacity-100" /></div>
                <div className="num mt-4 text-3xl font-bold">{v?.count ?? "—"}<span className="ml-1 text-sm font-normal opacity-75">batches</span></div>
                <div className="num mt-1 text-xs opacity-85">{v ? fmtTk(v.value) : ""} at cost</div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="mt-8 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="mb-3 font-display text-lg font-bold text-slate-900">Sales, last 7 days</h2>
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={data?.salesTrend ?? []}>
                <CartesianGrid vertical={false} stroke="var(--color-border)" />
                <XAxis dataKey="date" tickFormatter={(d: string) => new Date(d).toLocaleDateString("en-GB", { weekday: "short" })} tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "var(--color-muted-foreground)", fontFamily: "IBM Plex Mono" }} axisLine={false} tickLine={false} width={50} />
                <Tooltip formatter={(v: number) => fmtTk(v)} labelFormatter={(d: string) => fmtDate(d)} contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="revenue" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <h3 className="mb-2 mt-6 eyebrow">Top sellers (units)</h3>
          <ol className="divide-y divide-slate-100 border-y border-slate-100">
            {data?.topSelling.map((t, i) => <li key={t.brandName} className="flex items-center gap-3 py-2 text-sm"><span className="num w-5 text-slate-400">{i + 1}</span><span className="flex-1 font-medium text-slate-800">{t.brandName}</span><span className="num font-semibold text-emerald-700">{t.units}</span></li>)}
          </ol>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="mb-1 font-display text-lg font-bold text-slate-900">Leave the shelf first</h2>
          <p className="mb-3 text-xs text-slate-500">Batches expiring within 30 days. The billing counter picks these automatically.</p>
          <div className="divide-y divide-slate-100 border-y border-slate-100">
            {near.data?.map((b) => (
              <div key={b.id} className="flex items-center gap-3 py-2.5 text-sm">
                <div className="min-w-0 flex-1"><div className="truncate font-medium text-slate-900">{medName(b.medicineId)}</div><div className="num text-xs text-slate-500">{b.batchNumber} · {b.shelfLocation}</div></div>
                <span className="num text-xs font-medium text-slate-700">{b.currentQuantity} u</span>
                <ExpiryBadge date={b.expiryDate} />
              </div>
            ))}
            {near.data?.length === 0 && <div className="py-6 text-sm text-slate-500">Nothing expiring in the next 30 days.</div>}
          </div>
        </div>
      </section>
    </>
  );
}
