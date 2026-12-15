import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/app/AppShell";
import { ExpiryBadge, tierLabel, tierStyle } from "@/components/app/Expiry";
import { StockInDialog } from "@/components/app/StockInDialog";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { daysUntil, fmtDate, fmtTk } from "@/lib/dates";
import { expiryTier } from "@/lib/fefo";
import { pageHead } from "@/lib/page-head";
import { cn } from "@/lib/utils";
import type { ExpiryTier } from "@/lib/types";

export const Route = createFileRoute("/batches")({
  validateSearch: (s: Record<string, unknown>): { new?: boolean } => (s["new"] ? { new: true } : {}),
  head: () => pageHead("Batches & stock-in", "Every batch on the shelf, colour-coded by expiry."),
  component: () => <AppShell><Batches /></AppShell>,
});

function Batches() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [tier, setTier] = useState<ExpiryTier | "">("");
  const { data } = useQuery({ queryKey: ["batches", { tier }], queryFn: () => api.batches.list({ expiry: tier }) });
  const meds = useQuery({ queryKey: ["medicines", {}], queryFn: () => api.medicines.list() });
  const sups = useQuery({ queryKey: ["suppliers"], queryFn: api.suppliers.list });
  const status = useMutation({ mutationFn: (v: { id: string; s: "RETURNED" | "EXPIRED" }) => api.batches.setStatus(v.id, v.s), onSuccess: () => { qc.invalidateQueries(); toast.success("Batch updated"); } });
  const name = (id: string) => meds.data?.data.find((m) => m.id === id)?.brandName ?? id;
  const sup = (id: string) => sups.data?.find((s) => s.id === id)?.name.replace(/ (Pharmaceuticals|Laboratories)? ?Ltd\.|Limited/, "") ?? "—";

  return (
    <>
      <PageHeader eyebrow="Inventory" title="Batches & stock-in" note="Sorted by expiry date — the order the counter sells them in.">
        <Button onClick={() => navigate({ to: "/batches", search: { new: true } })}>Receive batch</Button>
      </PageHeader>
      <div className="mb-4 flex flex-wrap gap-1.5">
        {(["", "EXPIRED", "D30", "D60", "D90", "HEALTHY"] as const).map((t) => (
          <button key={t} onClick={() => setTier(t)} className={cn("rounded-lg border px-3 py-1.5 text-xs font-medium", t && tierStyle[t], tier === t ? "ring-2 ring-primary ring-offset-1" : "opacity-85 hover:opacity-100", !t && "bg-white border-slate-200")}>{t ? tierLabel[t] : "All batches"}</button>
        ))}
      </div>
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full min-w-[900px] text-sm">
          <thead><tr className="border-b border-slate-200 bg-slate-50/80 text-left">{["", "Medicine", "Batch", "Supplier", "Expiry", "Units", "Value at cost", "Status", ""].map((h, i) => <th key={i} className="eyebrow py-2.5 pr-3">{h}</th>)}</tr></thead>
          <tbody>
            {data?.map((b) => {
              const t = expiryTier(daysUntil(b.expiryDate));
              return (
                <tr key={b.id} className="border-b">
                  <td className="w-1 pr-3"><span className={cn("block h-8 w-1 rounded-full", t === "HEALTHY" ? "bg-healthy" : t === "D90" ? "bg-notice" : t === "D60" ? "bg-warning" : "bg-critical")} /></td>
                  <td className="py-2 pr-3 font-medium">{name(b.medicineId)}</td>
                  <td className="num pr-3">{b.batchNumber}</td>
                  <td className="pr-3 text-muted-foreground">{sup(b.supplierId)}</td>
                  <td className="pr-3"><span className="num mr-2">{fmtDate(b.expiryDate)}</span><ExpiryBadge date={b.expiryDate} /></td>
                  <td className="num pr-3">{b.currentQuantity}</td>
                  <td className="num pr-3">{fmtTk(b.currentQuantity * b.purchaseUnitPrice)}</td>
                  <td className="num pr-3 text-xs">{b.status}</td>
                  <td className="text-right">{b.currentQuantity > 0 && b.status !== "RETURNED" && t !== "HEALTHY" && <button className="text-primary hover:underline" onClick={() => status.mutate({ id: b.id, s: "RETURNED" })}>Return to supplier</button>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <StockInDialog open={!!search.new} onClose={() => navigate({ to: "/batches", search: {} })} />
    </>
  );
}
