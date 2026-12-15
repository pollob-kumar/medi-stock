import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  MapPin,
  PackageCheck,
  ShieldCheck,
  Smartphone,
  Wallet,
  Minus,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { StorefrontShell } from "@/components/store/StorefrontShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { api } from "@/lib/api";
import { useUser } from "@/lib/auth";
import { clearCart, removeFromCart, setCartQuantity, useCart } from "@/lib/cart";
import { fmtTk } from "@/lib/dates";
import { pageHead } from "@/lib/page-head";
import { cn } from "@/lib/utils";
import type { PaymentMethod } from "@/lib/types";

export const Route = createFileRoute("/checkout")({
  head: () => pageHead("Checkout & Payment", "Complete your payment so MediStock can pack your medicines ready for express pickup."),
  component: CheckoutPage,
});

const PAYMENT_OPTIONS: { id: PaymentMethod; label: string; sub: string; icon: typeof Smartphone }[] = [
  { id: "BKASH", label: "bKash", sub: "Instant mobile wallet payment", icon: Smartphone },
  { id: "NAGAD", label: "Nagad", sub: "Instant mobile wallet payment", icon: Smartphone },
  { id: "CARD", label: "Card", sub: "Visa / Mastercard / Nexus", icon: CreditCard },
  { id: "CASH", label: "Pay at Pickup", sub: "Reserve packet & pay at counter", icon: Wallet },
];

function CheckoutPage() {
  const user = useUser();
  const cart = useCart();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [pickupNote, setPickupNote] = useState("");
  const [rxNote, setRxNote] = useState("");
  const [payMethod, setPayMethod] = useState<PaymentMethod>("BKASH");
  const [walletRef, setWalletRef] = useState("");
  const [ddiAck, setDdiAck] = useState(false);

  useEffect(() => {
    if (user) {
      setName((prev) => prev || user.name);
      setPhone((prev) => prev || user.phone);
      setEmail((prev) => prev || user.email);
    }
  }, [user]);

  const settings = useQuery({ queryKey: ["store", "settings"], queryFn: api.store.settings });
  const medIds = cart.map((i) => i.medicineId);
  const ddi = useQuery({
    queryKey: ["checkout", "ddi", medIds],
    queryFn: () => api.clinical.checkDdi(medIds),
    enabled: medIds.length > 1,
  });

  const hasDdi = (ddi.data?.alerts.length ?? 0) > 0;
  const hasRx = cart.some((i) => i.requiresPrescription);
  const subtotal = cart.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const vatRate = settings.data?.vatRate ?? 0;
  const vat = +(subtotal * (vatRate / 100)).toFixed(2);
  const net = +(subtotal + vat).toFixed(2);

  const placeOrder = useMutation({
    mutationFn: () =>
      api.orders.create({
        customerName: name.trim(),
        customerPhone: phone.trim(),
        ...(email.trim() ? { customerEmail: email.trim() } : {}),
        items: cart.map((i) => ({ medicineId: i.medicineId, requestedQuantity: i.quantity })),
        paymentMethod: payMethod,
        ...(walletRef.trim() ? { transactionId: walletRef.trim() } : {}),
        ...(rxNote.trim() ? { prescriptionNote: rxNote.trim() } : {}),
        ...(pickupNote.trim() ? { pickupNote: pickupNote.trim() } : {}),
        ddiWarningAcknowledged: !hasDdi || ddiAck,
      }),
    onSuccess: (res) => {
      clearCart();
      qc.invalidateQueries();
      toast.success(`Order ${res.order.orderNumber} placed! Pickup Token: ${res.order.pickupCode}`);
      navigate({ to: "/orders", search: { code: res.order.pickupCode } });
    },
    onError: (e) => toast.error(e.message),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cart.length) return;
    if (!name.trim() || !phone.trim()) {
      toast.error("Please enter your name and phone number for express pickup.");
      return;
    }
    if (hasDdi && !ddiAck) {
      toast.error("Please acknowledge the drug interaction notice first.");
      return;
    }
    placeOrder.mutate();
  };

  return (
    <StorefrontShell>
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <Link to="/" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#059669]">
          <ArrowLeft className="h-4 w-4" />
          Continue shopping medicines
        </Link>

        <h1 className="font-display text-3xl font-semibold text-slate-900">Express Pickup Checkout</h1>
        <p className="mt-1 text-sm text-slate-600">
          Complete your payment now and MediStock will pack your medicines so you can skip the counter queue.
        </p>

        {cart.length === 0 ? (
          <div className="mt-8 rounded-xl border border-slate-200 bg-white py-16 text-center">
            <p className="font-medium text-slate-900">Your cart is empty</p>
            <p className="mt-1 text-sm text-slate-500">Add medicines from the catalog before checking out.</p>
            <Button asChild className="mt-4 bg-[#059669] hover:bg-[#047857]">
              <Link to="/">Browse Medicines</Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 grid gap-8 lg:grid-cols-[1fr_390px] lg:items-start">
            <div className="space-y-6">
              {/* Account hint if guest */}
              {!user && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-sm">
                  <div className="text-emerald-950">
                    Want to save your orders in <span className="font-semibold">My Orders</span>? Sign in or register in seconds.
                  </div>
                  <div className="flex gap-2">
                    <Button type="button" size="sm" variant="outline" asChild className="bg-white">
                      <Link to="/login" search={{ redirect: "/checkout" }}>Login</Link>
                    </Button>
                    <Button type="button" size="sm" asChild className="bg-[#059669] hover:bg-[#047857]">
                      <Link to="/signup" search={{ redirect: "/checkout" }}>Sign up</Link>
                    </Button>
                  </div>
                </div>
              )}

              {/* Pickup Location */}
              <section className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-[#059669]">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-emerald-700">Express Pickup Counter</div>
                    <div className="mt-0.5 font-semibold text-slate-900">
                      {settings.data?.pharmacyName ?? "Shifa Community Pharmacy"} · {settings.data?.branch ?? "Dhanmondi 27"}
                    </div>
                    <div className="text-xs text-slate-500">{settings.data?.address} · Tel: {settings.data?.phone}</div>
                  </div>
                </div>
              </section>

              {/* Customer Details */}
              <section className="rounded-xl border border-slate-200 bg-white p-5">
                <h2 className="font-display text-xl font-semibold text-slate-900">1. Customer & Pickup Details</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="cust-name">Full Name *</Label>
                    <Input id="cust-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name for packet label" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="cust-phone">Mobile Number *</Label>
                    <Input id="cust-phone" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01XXXXXXXXX" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="cust-email">Email (optional)</Label>
                    <Input id="cust-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Receipt & tracking" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="pickup-note">Arrival / Pickup Note (optional)</Label>
                    <Input id="pickup-note" value={pickupNote} onChange={(e) => setPickupNote(e.target.value)} placeholder="e.g. Picking up at 5:30 PM" />
                  </div>
                </div>
                {hasRx && (
                  <div className="mt-4 space-y-1.5 rounded-lg border border-amber-200 bg-amber-50/70 p-3.5">
                    <Label htmlFor="rx-note" className="text-amber-950">Prescription Reference (your cart includes Rx medicine)</Label>
                    <Input
                      id="rx-note"
                      value={rxNote}
                      onChange={(e) => setRxNote(e.target.value)}
                      placeholder="Doctor / hospital name or Rx note (please bring Rx at pickup)"
                      className="bg-white"
                    />
                  </div>
                )}
              </section>

              {/* DDI Safety Notice */}
              {hasDdi && (
                <section className="rounded-xl border border-rose-300 bg-rose-50 p-5">
                  <div className="flex items-center gap-2 font-semibold text-rose-900">
                    <AlertTriangle className="h-5 w-5 text-rose-600" />
                    Clinical Safety Notice — Drug Interaction Detected
                  </div>
                  <div className="mt-3 space-y-2 text-sm text-rose-950">
                    {ddi.data?.alerts.map((a) => (
                      <div key={a.id} className="rounded-lg border border-rose-200 bg-white p-3">
                        <div className="flex items-center justify-between font-medium">
                          <span>{a.medicineA} + {a.medicineB}</span>
                          <span className="num rounded bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-800">{a.severity}</span>
                        </div>
                        <p className="mt-1 text-xs text-slate-600">{a.clinicalRisk} — {a.recommendation}</p>
                      </div>
                    ))}
                  </div>
                  <label className="mt-3 flex cursor-pointer items-start gap-2 text-sm text-rose-950">
                    <Checkbox checked={ddiAck} onCheckedChange={(v) => setDdiAck(!!v)} className="mt-0.5" />
                    <span>I understand this interaction notice and will confirm dosage with the MediStock pharmacist at pickup.</span>
                  </label>
                </section>
              )}

              {/* Payment Method */}
              <section className="rounded-xl border border-slate-200 bg-white p-5">
                <h2 className="font-display text-xl font-semibold text-slate-900">2. Direct Payment</h2>
                <p className="mt-0.5 text-xs text-slate-500">Pay online to mark your packet priority for immediate packing.</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {PAYMENT_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPayMethod(opt.id)}
                      className={cn(
                        "flex items-start gap-3 rounded-lg border p-3.5 text-left transition-all",
                        payMethod === opt.id
                          ? "border-[#059669] bg-emerald-50/70 ring-1 ring-[#059669]"
                          : "border-slate-200 hover:bg-slate-50",
                      )}
                    >
                      <opt.icon className={cn("mt-0.5 h-5 w-5", payMethod === opt.id ? "text-[#059669]" : "text-slate-400")} />
                      <div>
                        <div className="text-sm font-semibold text-slate-900">{opt.label}</div>
                        <div className="text-xs text-slate-500">{opt.sub}</div>
                      </div>
                    </button>
                  ))}
                </div>

                {payMethod !== "CASH" && (
                  <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50/50 p-3.5 text-sm">
                    <div className="font-medium text-emerald-950">
                      {payMethod === "BKASH" && "bKash Merchant: 01911-224466 (Payment Reference optional in demo)"}
                      {payMethod === "NAGAD" && "Nagad Merchant: 01911-224466 (Payment Reference optional in demo)"}
                      {payMethod === "CARD" && "Instant Card Payment Gateway (Simulated in demo mode)"}
                    </div>
                    <Input
                      className="mt-2 bg-white"
                      value={walletRef}
                      onChange={(e) => setWalletRef(e.target.value)}
                      placeholder={payMethod === "CARD" ? "Cardholder / last 4 digits (optional)" : "Transaction ID or wallet number (optional)"}
                    />
                  </div>
                )}
              </section>
            </div>

            {/* Order Summary */}
            <aside className="sticky top-28 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between border-b pb-3">
                <h2 className="font-display text-xl font-semibold">Order Summary</h2>
                <span className="num text-xs text-slate-500">{cart.reduce((s, i) => s + i.quantity, 0)} units</span>
              </div>

              <div className="divide-y max-h-72 overflow-y-auto pr-1">
                {cart.map((item) => (
                  <div key={item.medicineId} className="flex items-start justify-between gap-2 py-3 text-sm">
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-slate-900 truncate">{item.brandName}</div>
                      <div className="text-xs text-slate-500">{fmtTk(item.unitPrice)} × {item.quantity}</div>
                      <div className="mt-1.5 flex items-center gap-1.5">
                        <button type="button" className="rounded border px-1.5 text-xs" onClick={() => setCartQuantity(item.medicineId, item.quantity - 1)}>
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="num text-xs">{item.quantity}</span>
                        <button type="button" className="rounded border px-1.5 text-xs" onClick={() => setCartQuantity(item.medicineId, item.quantity + 1)}>
                          <Plus className="h-3 w-3" />
                        </button>
                        <button type="button" className="ml-1 text-slate-400 hover:text-rose-600" onClick={() => removeFromCart(item.medicineId)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="num font-semibold text-slate-900">{fmtTk(item.unitPrice * item.quantity)}</div>
                  </div>
                ))}
              </div>

              <dl className="num mt-4 space-y-1.5 border-t pt-3 text-sm">
                <div className="flex justify-between text-slate-600">
                  <dt>Subtotal</dt>
                  <dd>{fmtTk(subtotal)}</dd>
                </div>
                {vat > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <dt>VAT ({vatRate}%)</dt>
                    <dd>{fmtTk(vat)}</dd>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <dt>Packing & Express Pickup</dt>
                  <dd className="text-emerald-700 font-medium">FREE</dd>
                </div>
                <div className="flex justify-between border-t pt-2.5 text-lg font-bold text-slate-900">
                  <dt>Net Payable</dt>
                  <dd className="text-[#059669]">{fmtTk(net)}</dd>
                </div>
              </dl>

              <Button
                type="submit"
                disabled={placeOrder.isPending || (hasDdi && !ddiAck)}
                className="mt-5 h-11 w-full rounded-lg bg-[#059669] text-sm font-semibold text-white hover:bg-[#047857]"
              >
                <PackageCheck className="mr-2 h-4 w-4" />
                {placeOrder.isPending
                  ? "Confirming & Reserving Stock…"
                  : payMethod === "CASH"
                    ? `Reserve Packet · ${fmtTk(net)}`
                    : `Pay ${fmtTk(net)} & Place Order`}
              </Button>

              <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
                <ShieldCheck className="h-3.5 w-3.5 text-[#059669]" />
                <span>FEFO batch reserved instantly on order</span>
              </div>
              <div className="mt-1 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#059669]" />
                <span>Receive Pickup Token immediately</span>
              </div>
            </aside>
          </form>
        )}
      </div>
    </StorefrontShell>
  );
}
