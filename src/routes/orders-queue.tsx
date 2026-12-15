import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PackageCheck, Play, CheckCircle2, Receipt, XCircle } from "lucide-react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/app/AppShell";
import { ExpiryBadge } from "@/components/app/Expiry";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { fmtTk } from "@/lib/dates";
import { pageHead } from "@/lib/page-head";
import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/lib/types";

export const Route = createFileRoute("/orders-queue")({
  head: () => pageHead("Online orders", "Pack customer orders ahead of pickup so buyers skip the queue."),
  component: () => <AppShell><OrdersQueue /></AppShell>,
});

const tabs: { label: string; value: OrderStatus | "" }[] = [
  { label: "All", value: "" },
  { label: "Pending", value: "PENDING" },
  { label: "Packing", value: "PACKING" },
  { label: "Ready for pickup", value: "READY_FOR_PICKUP" },
  { label: "Picked up", value: "PICKED_UP" },
  { label: "Cancelled", value: "CANCELLED" },
];

const pillCls: Record<OrderStatus, string> = {
  PENDING: "bg-warning-soft text-warning",
  PACKING: "bg-notice-soft text-foreground",
  READY_FOR_PICKUP: "bg-healthy-soft text-healthy",
  PICKED_UP: "bg-muted text-muted-foreground",
  CANCELLED: "bg-critical-soft text-critical",
};

function OrdersQueue() {
  const qc = useQueryClient();
  const [status, setStatus] = useState<OrderStatus | "">("");
  const [q, setQ] = useState("");

  const orders = useQuery({
    queryKey: ["staff-orders", status, q],
    queryFn: () => api.orders.list({ status: status || undefined, q: q || undefined }),
    refetchInterval: 5000,
  });

  const update = useMutation({
    mutationFn: ({ id, next }: { id: string; next: OrderStatus }) => api.orders.setStatus(id, next),
    onSuccess: (res) => {
      qc.invalidateQueries();
      toast.success(`${res.order.pickupCode} → ${res.order.orderStatus.replace(/_/g, " ")}`);
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <>
      <PageHeader
        eyebrow="Express pickup"
        title="Online orders"
        note="Pack paid and reserved orders using the assigned FEFO shelf and batch numbers. Completing pickup automatically records the invoice."
      />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {tabs.map((t) => (
            <button
              key={t.label}
              type="button"
              onClick={() => setStatus(t.value)}
              className={cn(
                "rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                status === t.value
                  ? "border-primary bg-primary text-primary-foreground shadow-xs"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        <Input
          className="w-72 bg-white"
          placeholder="Pickup token, order #, customer or phone"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      <div className="space-y-4">
        {orders.data?.length === 0 && (
          <div className="rounded-xl border border-slate-200 bg-white py-14 text-center text-sm text-slate-500 shadow-xs">
            No online orders match this filter.
          </div>
        )}

        {orders.data?.map((o) => (
          <article key={o.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="num rounded-lg bg-primary px-3 py-1.5 text-sm font-bold text-primary-foreground">
                  {o.pickupCode}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="num font-semibold text-slate-900">{o.orderNumber}</span>
                    <span className={cn("num rounded-full px-2.5 py-0.5 text-[11px] font-semibold", pillCls[o.orderStatus])}>
                      {o.orderStatus.replace(/_/g, " ")}
                    </span>
                    <span className={cn("num rounded-full border px-2.5 py-0.5 text-[11px] font-medium", o.paymentStatus === "PAID" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-slate-200 text-slate-600")}>
                      {o.paymentStatus} · {o.paymentMethod}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    {o.customerName} · {o.customerPhone} · Placed {new Date(o.createdAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}
                    {o.pickupNote && <span className="ml-2 text-foreground">· Note: “{o.pickupNote}”</span>}
                  </div>
                </div>
              </div>

              <div className="text-right">
                <div className="num text-lg font-semibold">{fmtTk(o.netPayable)}</div>
                {o.transactionId && <div className="num text-[11px] text-muted-foreground">Tx: {o.transactionId}</div>}
              </div>
            </div>

            {/* Pick list */}
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left text-muted-foreground">
                    <th className="py-1 font-normal">Medicine</th>
                    <th className="py-1 font-normal">Shelf</th>
                    <th className="py-1 font-normal">FEFO Batch</th>
                    <th className="py-1 font-normal">Expiry</th>
                    <th className="py-1 text-right font-normal">Qty</th>
                    <th className="py-1 text-right font-normal">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {o.items.map((it, idx) => (
                    <tr key={idx}>
                      <td className="py-1.5 font-medium">{it.brandName} <span className="font-normal text-muted-foreground">{it.strength}</span></td>
                      <td className="num py-1.5">{it.shelfLocation || "—"}</td>
                      <td className="num py-1.5">#{it.batchNumber}</td>
                      <td className="py-1.5"><ExpiryBadge date={it.expiryDate} /></td>
                      <td className="num py-1.5 text-right">{it.quantity}</td>
                      <td className="num py-1.5 text-right">{fmtTk(it.subtotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {o.prescriptionNote && (
              <div className="mt-3 rounded-sm border border-warning/40 bg-warning-soft px-3 py-1.5 text-xs text-warning">
                Rx note: {o.prescriptionNote} — verify prescription before handover.
              </div>
            )}

            {/* Actions */}
            <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
              {o.orderStatus === "PENDING" && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-critical"
                    disabled={update.isPending}
                    onClick={() => update.mutate({ id: o.id, next: "CANCELLED" })}
                  >
                    <XCircle className="mr-1.5 h-3.5 w-3.5" />
                    Cancel & restock
                  </Button>
                  <Button
                    size="sm"
                    disabled={update.isPending}
                    onClick={() => update.mutate({ id: o.id, next: "PACKING" })}
                  >
                    <Play className="mr-1.5 h-3.5 w-3.5" />
                    Start packing
                  </Button>
                </>
              )}
              {o.orderStatus === "PACKING" && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-critical"
                    disabled={update.isPending}
                    onClick={() => update.mutate({ id: o.id, next: "CANCELLED" })}
                  >
                    Cancel & restock
                  </Button>
                  <Button
                    size="sm"
                    disabled={update.isPending}
                    onClick={() => update.mutate({ id: o.id, next: "READY_FOR_PICKUP" })}
                  >
                    <PackageCheck className="mr-1.5 h-3.5 w-3.5" />
                    Mark packet ready
                  </Button>
                </>
              )}
              {o.orderStatus === "READY_FOR_PICKUP" && (
                <Button
                  size="sm"
                  disabled={update.isPending}
                  onClick={() => update.mutate({ id: o.id, next: "PICKED_UP" })}
                >
                  <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                  Complete pickup & issue invoice
                </Button>
              )}
              {o.orderStatus === "PICKED_UP" && o.saleId && (
                <Button size="sm" variant="outline" asChild>
                  <Link to="/sales/$id" params={{ id: o.saleId }}>
                    <Receipt className="mr-1.5 h-3.5 w-3.5" />
                    View invoice
                  </Link>
                </Button>
              )}
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
