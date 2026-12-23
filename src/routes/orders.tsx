import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Clock, Package, PackageCheck, Search, XCircle, MapPin, ArrowLeft } from "lucide-react";
import { StorefrontShell } from "@/components/store/StorefrontShell";
import { SITE_ROUTES } from "@/config/site.config";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { useUser } from "@/lib/auth";
import { fmtDate, fmtTk } from "@/lib/dates";
import { pageHead } from "@/lib/page-head";
import { cn } from "@/lib/utils";
import type { OnlineOrder, OrderStatus } from "@/lib/types";

export const Route = createFileRoute("/orders")({
  validateSearch: (s: Record<string, unknown>): { code?: string } =>
    typeof s["code"] === "string" && s["code"] ? { code: s["code"] } : {},
  head: () => pageHead("My Orders & Pickup Tracking", "Track your MediStock medicine packet status and Express Pickup Token."),
  component: OrdersPage,
});

const STEPS: { status: OrderStatus; label: string }[] = [
  { status: "PENDING", label: "Order Placed" },
  { status: "PACKING", label: "Packing" },
  { status: "READY_FOR_PICKUP", label: "Packet Ready" },
  { status: "PICKED_UP", label: "Picked Up" },
];

const STATUS_BADGE: Record<OrderStatus, { label: string; cls: string }> = {
  PENDING: { label: "Order Placed · Waiting to Pack", cls: "bg-amber-100 text-amber-800" },
  PACKING: { label: "Pharmacist Packing Medicines", cls: "bg-sky-100 text-sky-800" },
  READY_FOR_PICKUP: { label: "Packet Ready for Pickup!", cls: "bg-emerald-100 text-emerald-800 ring-1 ring-emerald-300" },
  PICKED_UP: { label: "Picked Up", cls: "bg-slate-100 text-slate-700" },
  CANCELLED: { label: "Cancelled", cls: "bg-rose-100 text-rose-700" },
};

function OrdersPage() {
  const user = useUser();
  const { code } = Route.useSearch();
  const [trackInput, setTrackInput] = useState(code ?? "");
  const [trackQuery, setTrackQuery] = useState(code ?? "");

  const settings = useQuery({ queryKey: ["store", "settings"], queryFn: api.store.settings });
  const myOrders = useQuery({
    queryKey: ["orders", "my", user?.id],
    queryFn: api.orders.my,
    enabled: !!user,
    refetchInterval: 5000,
  });

  const tracked = useQuery({
    queryKey: ["orders", "track", trackQuery],
    queryFn: () => api.orders.track(trackQuery),
    enabled: !!trackQuery.trim(),
    refetchInterval: 5000,
  });

  // Merge tracked order if guest or searching by specific code, otherwise show user's orders
  const orders: OnlineOrder[] = trackQuery.trim()
    ? tracked.data ?? []
    : myOrders.data ?? [];

  return (
    <StorefrontShell>
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <Link to="/" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-primary">
          <ArrowLeft className="h-4 w-4" />
          Back to MediStock Store
        </Link>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-3xl font-semibold text-slate-900">
              {user && !trackQuery ? "My Medicine Orders" : "Track Pickup Packet"}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Show your Express Pickup Token at the MediStock counter when your packet is marked <span className="font-semibold text-emerald-700">Packet Ready</span>.
            </p>
          </div>
        </div>

        {/* Search / Track Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setTrackQuery(trackInput.trim());
          }}
          className="mt-6 flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-xs"
        >
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={trackInput}
              onChange={(e) => {
                setTrackInput(e.target.value);
                if (!e.target.value.trim()) setTrackQuery("");
              }}
              placeholder="Enter Pickup Token (e.g. PK-401), Order #, or Phone"
              className="pl-9"
            />
          </div>
          <Button type="submit" className="bg-primary hover:bg-primary-hover">
            Track Order
          </Button>
          {trackQuery && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setTrackInput("");
                setTrackQuery("");
              }}
            >
              Clear
            </Button>
          )}
        </form>

        {/* Results */}
        <div className="mt-6 space-y-5">
          {!user && !trackQuery && (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
              <PackageCheck className="mx-auto h-10 w-10 text-primary" />
              <h2 className="mt-3 font-display text-xl font-semibold text-slate-900">Sign in or enter your Pickup Token</h2>
              <p className="mt-1 text-sm text-slate-500">
                Enter your phone number or pickup token above (try <span className="num font-semibold text-slate-700">PK-401</span>), or sign in to see all your orders.
              </p>
              <div className="mt-5 flex justify-center gap-2">
                <Button asChild variant="outline">
                  <Link to="/login" search={{ redirect: "/orders" }}>Login</Link>
                </Button>
                <Button asChild className="bg-primary hover:bg-primary-hover">
                  <Link to="/signup" search={{ redirect: "/orders" }}>Sign up</Link>
                </Button>
              </div>
            </div>
          )}

          {(user || trackQuery) && orders.length === 0 && !myOrders.isLoading && !tracked.isLoading && (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
              <Package className="mx-auto h-10 w-10 text-slate-400" />
              <p className="mt-3 font-medium text-slate-900">No orders found</p>
              <p className="mt-1 text-sm text-slate-500">
                {trackQuery ? `No order matched “${trackQuery}”.` : "You haven't placed an online pickup order yet."}
              </p>
              <Button asChild className="mt-4 bg-primary hover:bg-primary-hover">
                <Link to="/">Order Medicines Now</Link>
              </Button>
            </div>
          )}

          {orders.map((order) => {
            const stepIndex = STEPS.findIndex((s) => s.status === order.orderStatus);
            const badge = STATUS_BADGE[order.orderStatus];
            return (
              <article key={order.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 bg-slate-50/70 px-5 py-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="rounded-lg bg-primary px-3 py-1.5 text-white">
                      <div className="text-[10px] uppercase tracking-wider text-emerald-100">Pickup Token</div>
                      <div className="num text-lg font-bold leading-tight">{order.pickupCode}</div>
                    </div>
                    <div>
                      <div className="num text-sm font-semibold text-slate-900">{order.orderNumber}</div>
                      <div className="text-xs text-slate-500">
                        {new Date(order.createdAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })} · {order.customerName} ({order.customerPhone})
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className={cn("rounded-full px-3 py-1 text-xs font-semibold", badge.cls)}>
                      {badge.label}
                    </span>
                    <span className={cn(
                      "num rounded-full px-2.5 py-1 text-xs font-semibold",
                      order.paymentStatus === "PAID" ? "bg-emerald-50 text-emerald-800 border border-emerald-200" : "bg-slate-100 text-slate-700",
                    )}>
                      {order.paymentStatus === "PAID" ? `PAID · ${order.paymentMethod}` : `PAY AT PICKUP (${order.paymentMethod})`}
                    </span>
                  </div>
                </div>

                {/* Progress Stepper */}
                <div className="border-b border-slate-100 px-5 py-4">
                  {order.orderStatus === "CANCELLED" ? (
                    <div className="flex items-center gap-2 text-sm text-rose-700">
                      <XCircle className="h-4 w-4" />
                      <span>This order was cancelled and reserved stock has been released.</span>
                    </div>
                  ) : (
                    <div className="grid grid-cols-4 gap-2">
                      {STEPS.map((s, idx) => {
                        const done = stepIndex >= idx;
                        const current = stepIndex === idx;
                        return (
                          <div key={s.status} className="flex flex-col items-center text-center">
                            <div className={cn(
                              "flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-colors",
                              done ? "bg-primary text-white" : "bg-slate-100 text-slate-400",
                              current && order.orderStatus !== "PICKED_UP" && "ring-4 ring-emerald-100",
                            )}>
                              {done ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                            </div>
                            <span className={cn("mt-1.5 text-[11px] font-medium", done ? "text-slate-900" : "text-slate-400")}>
                              {s.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Items & Pickup Info */}
                <div className="grid gap-4 p-5 md:grid-cols-[1fr_260px]">
                  <div>
                    <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Reserved Medicines (FEFO Verified)
                    </div>
                    <div className="divide-y rounded-lg border border-slate-100">
                      {order.items.map((it, idx) => (
                        <div key={idx} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                          <div>
                            <div className="font-medium text-slate-900">{it.brandName} <span className="font-normal text-slate-500">{it.strength}</span></div>
                            <div className="num text-[11px] text-slate-500">Batch #{it.batchNumber} · Exp {fmtDate(it.expiryDate)}</div>
                          </div>
                          <div className="text-right">
                            <div className="num text-xs text-slate-500">{it.quantity} × {fmtTk(it.unitPrice)}</div>
                            <div className="num font-semibold text-slate-900">{fmtTk(it.subtotal)}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col justify-between rounded-lg bg-slate-50 p-4 text-sm">
                    <div className="space-y-2">
                      <div className="flex items-start gap-2 text-xs text-slate-600">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                        <span>
                          <b className="text-slate-900">{settings.data?.pharmacyName ?? "MediStock"}</b>
                          <br />
                          {settings.data?.address}
                        </span>
                      </div>
                      {order.packedBy && (
                        <div className="flex items-center gap-2 text-xs text-slate-600">
                          <Clock className="h-3.5 w-3.5 text-primary" />
                          <span>Packed by {order.packedBy}</span>
                        </div>
                      )}
                      {order.transactionId && (
                        <div className="num text-[11px] text-slate-500">TxID: {order.transactionId}</div>
                      )}
                    </div>
                    <div className="mt-4 border-t border-slate-200 pt-3 flex items-baseline justify-between">
                      <span className="text-xs font-medium text-slate-600">Net Total</span>
                      <span className="num text-lg font-bold text-primary">{fmtTk(order.netPayable)}</span>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </StorefrontShell>
  );
}
