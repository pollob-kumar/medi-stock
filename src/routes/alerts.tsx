import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/app/AppShell";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { fmtTk } from "@/lib/dates";
import { downloadCsv } from "@/lib/csv";
import { pageHead } from "@/lib/page-head";
import { cn } from "@/lib/utils";
import type { Alert } from "@/lib/types";

export const Route = createFileRoute("/alerts")({
  validateSearch: (s: Record<string, unknown>): { type?: string } => (typeof s["type"] === "string" ? { type: s["type"] } : {}),
  head: () => pageHead("Expiry watch", "Expiry and low-stock alerts grouped by supplier for returns."),
  component: () => <AppShell><Alerts /></AppShell>,
});

const types = [["", "All"], ["EXPIRED", "Expired"], ["EXPIRY_30_DAYS", "≤ 30 days"], ["EXPIRY_60_DAYS", "31–60 days"], ["EXPIRY_90_DAYS", "61–90 days"], ["LOW_STOCK", "Low stock"]] as const;
const tone: Record<Alert["alertType"], string> = { EXPIRED: "bg-critical text-primary-foreground", EXPIRY_30_DAYS: "bg-critical-soft text-critical", EXPIRY_60_DAYS: "bg-warning-soft text-warning", EXPIRY_90_DAYS: "bg-notice-soft", LOW_STOCK: "bg-secondary" };

function Alerts() {
  const { type } = Route.useSearch();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["alerts", type], queryFn: () => api.alerts.list({ type, resolved: false }) });
  const resolve = useMutation({ mutationFn: api.alerts.resolve, onSuccess: () => { qc.invalidateQueries({ queryKey: ["alerts"] }); toast.success("Marked as handled"); } });
  const groups = Object.entries((data ?? []).reduce<Record<string, Alert[]>>((g, a) => { (g[a.supplierName] ??= []).push(a); return g; }, {}));
  return (
    <>
      <PageHeader eyebrow="Inventory" title="Expiry watch" note="Grouped by supplier so a return note can be prepared in one go." />
      <div className="mb-5 flex flex-wrap gap-1.5">
        {types.map(([k, l]) => <button key={k} onClick={() => navigate({ to: "/alerts", search: k ? { type: k } : {} })} className={cn("rounded-lg border px-3 py-1.5 text-xs font-medium", (type ?? "") === k ? "border-primary bg-primary text-primary-foreground shadow-xs" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50")}>{l}</button>)}
      </div>
      {groups.length === 0 && <p className="rounded-xl border border-slate-200 bg-white py-10 text-center text-sm text-slate-500">No open alerts.</p>}
      <div className="space-y-6">
        {groups.map(([sup, list]) => (
          <section key={sup} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-3 flex items-baseline justify-between border-b border-slate-100 pb-2.5">
              <h2 className="font-display text-lg font-bold text-slate-900">{sup === "—" ? "Reorder needed" : sup}</h2>
              <div className="flex items-center gap-3 text-sm">
                <span className="num text-slate-500">{fmtTk(list.reduce((s, a) => s + a.valueAtRisk, 0))} at risk</span>
                {sup !== "—" && <Button size="sm" variant="outline" onClick={() => downloadCsv(`return-${sup.split(" ")[0]}.csv`, list.map((a) => ({ medicine: a.brandName, batch: a.batchNumber, quantity: a.quantity, days_remaining: a.daysRemaining, value: a.valueAtRisk })))}>Return note</Button>}
              </div>
            </div>
            <div className="divide-y divide-slate-100">
              {list.map((a) => (
                <div key={a.id} className="flex items-center gap-4 py-2.5 text-sm">
                  <span className={cn("num w-28 rounded-md px-2 py-0.5 text-center text-[11px] font-medium", tone[a.alertType])}>{a.alertType === "LOW_STOCK" ? "LOW STOCK" : a.daysRemaining < 0 ? `${-a.daysRemaining}d ago` : `${a.daysRemaining}d left`}</span>
                  <span className="flex-1 font-medium text-slate-900">{a.brandName}</span>
                  <span className="num w-32 text-slate-500">{a.batchNumber}</span>
                  <span className="num w-16 text-right">{a.quantity} u</span>
                  <span className="num w-24 text-right">{a.valueAtRisk ? fmtTk(a.valueAtRisk) : ""}</span>
                  <button className="font-medium text-primary hover:underline" onClick={() => resolve.mutate(a.id)}>Handled</button>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
