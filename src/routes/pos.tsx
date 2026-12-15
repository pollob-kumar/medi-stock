import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Minus, Plus, X, Search, FileScan, Repeat } from "lucide-react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/app/AppShell";
import { ExpiryBadge } from "@/components/app/Expiry";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { api, type CartLine, type DdiAlert } from "@/lib/api";
import { fmtTk } from "@/lib/dates";
import { sellableBatches } from "@/lib/fefo";
import { pageHead } from "@/lib/page-head";
import { cn } from "@/lib/utils";
import type { PaymentMethod } from "@/lib/types";

export const Route = createFileRoute("/pos")({
  validateSearch: (s: Record<string, unknown>): { ddi?: boolean } => (s["ddi"] ? { ddi: true } : {}),
  head: () => pageHead("Billing counter", "FEFO billing with interaction checks and generic substitutes."),
  component: () => <AppShell><Pos /></AppShell>,
});

const sevCls = { SEVERE: "bg-critical text-primary-foreground", MODERATE: "bg-warning-soft text-warning", LOW: "bg-notice-soft text-foreground" } as const;

function Pos() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [hi, setHi] = useState(0);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [ack, setAck] = useState<string[]>([]);
  const [ddiOpen, setDdiOpen] = useState(false);
  const [confirmAck, setConfirmAck] = useState(false);
  const [subFor, setSubFor] = useState<string | null>(null);
  const [batchFor, setBatchFor] = useState<string | null>(null);
  const [ocrOpen, setOcrOpen] = useState(false);
  const [rx, setRx] = useState(false);
  const [pay, setPay] = useState<PaymentMethod>("CASH");
  const [discount, setDiscount] = useState(0);
  const [customer, setCustomer] = useState({ name: "", phone: "" });
  const searchRef = useRef<HTMLInputElement>(null);

  const meds = useQuery({ queryKey: ["medicines", {}], queryFn: () => api.medicines.list() });
  const batches = useQuery({ queryKey: ["batches", {}], queryFn: () => api.batches.list() });
  const settings = useQuery({ queryKey: ["settings"], queryFn: api.settings.get });
  const results = useMemo(() => { const s = q.trim().toLowerCase(); if (!s) return []; return (meds.data?.data ?? []).filter((m) => m.brandName.toLowerCase().includes(s) || m.genericName.toLowerCase().includes(s) || m.barcode.includes(s)).slice(0, 8); }, [q, meds.data]);
  const alloc = useQuery({ queryKey: ["alloc", cart], queryFn: () => api.pos.allocate(cart), enabled: cart.length > 0 });
  const ids = cart.map((c) => c.medicineId);
  const ddi = useQuery({ queryKey: ["ddi", ids], queryFn: () => api.clinical.checkDdi(ids), enabled: ids.length > 1 });
  const alerts: DdiAlert[] = ids.length > 1 ? ddi.data?.alerts ?? [] : [];
  const unacked = alerts.filter((a) => !ack.includes(a.id));
  useEffect(() => { if (unacked.length) { setDdiOpen(true); setConfirmAck(false); } }, [unacked.length]);

  const med = (id: string) => meds.data?.data.find((m) => m.id === id);
  const add = (id: string) => { const m = med(id); if (!m) return; if (m.totalStock === 0) { setSubFor(id); return; } setCart((c) => c.some((l) => l.medicineId === id) ? c.map((l) => l.medicineId === id ? { ...l, requestedQuantity: l.requestedQuantity + 1 } : l) : [...c, { medicineId: id, requestedQuantity: m.unitPrice > 30 ? 1 : 10 }]); setQ(""); setHi(0); searchRef.current?.focus(); };
  const setQty = (id: string, n: number) => setCart((c) => n <= 0 ? c.filter((l) => l.medicineId !== id) : c.map((l) => l.medicineId === id ? { ...l, requestedQuantity: n } : l));

  const lines = cart.map((l) => { const m = med(l.medicineId); const a = alloc.data?.allocations.find((x) => x.medicineId === l.medicineId); const price = m?.unitPrice ?? 0; return { l, m, a, subtotal: price * l.requestedQuantity }; });
  const subtotal = lines.reduce((s, x) => s + x.subtotal, 0);
  const vat = subtotal * ((settings.data?.vatRate ?? 0) / 100);
  const net = Math.max(0, subtotal + vat - discount);
  const short = lines.some((x) => (x.a?.shortfall ?? 0) > 0);

  const checkout = useMutation({
    mutationFn: () => api.sales.checkout({ ...(customer.name ? { customerName: customer.name } : {}), ...(customer.phone ? { customerPhone: customer.phone } : {}), items: cart, discount, paymentMethod: pay, prescriptionScanned: rx, ddiWarningAcknowledged: alerts.length > 0 && unacked.length === 0 }),
    onSuccess: (r) => { qc.invalidateQueries(); toast.success(`${r.sale.invoiceNumber} saved`); navigate({ to: "/sales/$id", params: { id: r.sale.id } }); },
    onError: (e) => toast.error(e.message),
  });

  return (
    <>
      <PageHeader eyebrow="Counter" title="Billing" note="Each line is filled from the batch that expires first. Expired batches are never sold.">
        <Button variant="outline" onClick={() => setOcrOpen(true)}><FileScan className="mr-1.5 h-4 w-4" />Scan prescription</Button>
      </PageHeader>
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div>
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input ref={searchRef} autoFocus value={q} onChange={(e) => { setQ(e.target.value); setHi(0); }} placeholder="Brand, generic or barcode — ↑ ↓ to move, Enter to add" className="h-11 rounded-xl bg-white pl-10 text-[15px] shadow-xs"
              onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); setHi((h) => Math.min(h + 1, results.length - 1)); } if (e.key === "ArrowUp") { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)); } if (e.key === "Enter" && results[hi]) add(results[hi]!.id); }} />
            {results.length > 0 && (
              <ul className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-md">
                {results.map((m, i) => (
                  <li key={m.id} onMouseEnter={() => setHi(i)} onClick={() => add(m.id)} className={cn("flex cursor-pointer items-center gap-3 px-3.5 py-2.5 text-sm", i === hi && "bg-emerald-50")}>
                    <div className="min-w-0 flex-1"><span className="font-medium text-slate-900">{m.brandName}</span> <span className="text-slate-500">· {m.genericName} {m.strength}</span><div className="num text-[11px] text-slate-400">{m.manufacturer} · {m.shelfLocation}</div></div>
                    <span className={cn("num text-xs", m.totalStock === 0 ? "text-critical" : m.totalStock <= m.reorderLevel ? "text-warning" : "text-slate-500")}>{m.totalStock === 0 ? "out" : `${m.totalStock} u`}</span>
                    <span className="num w-16 text-right font-medium text-primary">{fmtTk(m.unitPrice)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {alerts.length > 0 && (
            <button onClick={() => setDdiOpen(true)} className={cn("mt-4 flex w-full items-center justify-between rounded-xl border px-4 py-2.5 text-left text-sm", unacked.length ? "border-critical bg-critical-soft text-critical" : "border-slate-200 bg-white")}>
              <span>{alerts.length} interaction{alerts.length > 1 ? "s" : ""} in this bill — {unacked.length ? "pharmacist review required" : "acknowledged"}</span><span className="underline">Review</span>
            </button>
          )}

          <div className="mt-5 rounded-xl border border-slate-200 bg-white px-4 shadow-xs">
            {lines.length === 0 && <div className="py-16 text-center text-sm text-slate-500">Bill is empty. Start typing a medicine name.</div>}
            {lines.map(({ l, m, a, subtotal }) => m && (
              <div key={l.medicineId} className="border-b border-slate-100 py-3.5 last:border-b-0">
                <div className="flex items-start gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-slate-900">{m.brandName} <span className="font-normal text-slate-500">{m.strength}</span></div>
                    <div className="text-xs text-slate-500">{m.genericName} · {m.manufacturer}</div>
                  </div>
                  <div className="flex items-center rounded-lg border border-slate-200">
                    <button aria-label="Less" className="px-2 py-1.5" onClick={() => setQty(m.id, l.requestedQuantity - 1)}><Minus className="h-3.5 w-3.5" /></button>
                    <input aria-label="Quantity" className="num w-12 bg-transparent text-center text-sm outline-none" value={l.requestedQuantity} onChange={(e) => setQty(m.id, Number(e.target.value.replace(/\D/g, "")) || 0)} />
                    <button aria-label="More" className="px-2 py-1.5" onClick={() => setQty(m.id, l.requestedQuantity + 1)}><Plus className="h-3.5 w-3.5" /></button>
                  </div>
                  <div className="num w-24 text-right font-semibold text-slate-900">{fmtTk(subtotal)}</div>
                  <button aria-label="Remove" className="pt-1 text-slate-400 hover:text-critical" onClick={() => setQty(m.id, 0)}><X className="h-4 w-4" /></button>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                  {a?.allocated.map((x, i) => (
                    <span key={x.batchId} className="num inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2 py-1">
                      {i === 0 && !l.preferredBatchId && <span className="font-semibold text-primary">FEFO</span>}#{x.batchNumber} × {x.quantity} <ExpiryBadge date={x.expiryDate} />
                    </span>
                  ))}
                  {(a?.shortfall ?? 0) > 0 && <span className="num text-critical">short by {a!.shortfall}</span>}
                  <button className="font-medium text-primary hover:underline" onClick={() => setBatchFor(m.id)}>Batches</button>
                  {(m.totalStock <= m.reorderLevel || (a?.shortfall ?? 0) > 0) && <button className="inline-flex items-center gap-1 font-medium text-warning hover:underline" onClick={() => setSubFor(m.id)}><Repeat className="h-3 w-3" />Generic substitutes</button>}
                </div>
              </div>
            ))}
          </div>
        </div>

        <aside className="h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="eyebrow">Payment</div>
          <div className="mt-3 space-y-2">
            <Input placeholder="Customer name (optional)" value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} />
            <Input placeholder="Phone 01XXXXXXXXX" value={customer.phone} onChange={(e) => setCustomer({ ...customer, phone: e.target.value })} />
          </div>
          <div className="mt-4 grid grid-cols-4 gap-1.5">
            {(["CASH", "BKASH", "NAGAD", "CARD"] as const).map((p) => <button key={p} onClick={() => setPay(p)} className={cn("num rounded-lg border py-2 text-[11px] font-medium", pay === p ? "border-primary bg-primary text-primary-foreground" : "border-slate-200 hover:bg-slate-50")}>{p === "BKASH" ? "bKash" : p === "NAGAD" ? "Nagad" : p[0] + p.slice(1).toLowerCase()}</button>)}
          </div>
          <dl className="num mt-5 space-y-1.5 text-sm">
            <div className="flex justify-between"><dt className="text-slate-500">Subtotal</dt><dd>{fmtTk(subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">VAT {settings.data?.vatRate ?? 0}%</dt><dd>{fmtTk(vat)}</dd></div>
            <div className="flex items-center justify-between"><dt className="text-slate-500">Discount ৳</dt><dd><input aria-label="Discount" className="w-20 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-right" value={discount} onChange={(e) => setDiscount(Number(e.target.value.replace(/[^\d.]/g, "")) || 0)} /></dd></div>
            <div className="flex justify-between border-t border-slate-200 pt-2.5 text-lg font-bold text-slate-900"><dt>Net payable</dt><dd className="text-primary">{fmtTk(net)}</dd></div>
          </dl>
          <label className="mt-4 flex items-center gap-2 text-sm text-slate-700"><Checkbox checked={rx} onCheckedChange={(v) => setRx(!!v)} />Prescription seen</label>
          <Button className="mt-4 h-11 w-full" disabled={!cart.length || short || unacked.length > 0 || checkout.isPending} onClick={() => checkout.mutate()}>{checkout.isPending ? "Saving…" : "Complete sale & print"}</Button>
          {unacked.length > 0 && <p className="mt-2 text-xs text-critical">Acknowledge the interaction warning first.</p>}
        </aside>
      </div>

      <Dialog open={ddiOpen} onOpenChange={setDdiOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader><DialogTitle className="font-display text-2xl">Drug interaction warning</DialogTitle><DialogDescription>Review before dispensing these together.</DialogDescription></DialogHeader>
          <div className="space-y-3">
            {alerts.map((a) => (
              <div key={a.id} className="rounded-sm border p-3">
                <div className="flex items-center justify-between"><div className="font-medium">{a.medicineA} + {a.medicineB}</div><span className={cn("num rounded-sm px-1.5 py-0.5 text-[11px]", sevCls[a.severity])}>{a.severity}</span></div>
                <div className="text-xs text-muted-foreground">{a.drugA} × {a.drugB}</div>
                <p className="mt-2 text-sm"><b className="font-medium">Mechanism.</b> {a.mechanism}</p>
                <p className="mt-1 text-sm"><b className="font-medium">Risk.</b> {a.clinicalRisk}</p>
                <p className="mt-1 text-sm"><b className="font-medium">Advice.</b> {a.recommendation}</p>
              </div>
            ))}
          </div>
          <label className="flex items-start gap-2 text-sm"><Checkbox checked={confirmAck} onCheckedChange={(v) => setConfirmAck(!!v)} className="mt-0.5" />I have counselled the patient / confirmed with the prescriber.</label>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDdiOpen(false)}>Edit bill</Button>
            <Button variant="destructive" disabled={!confirmAck} onClick={() => { setAck(alerts.map((a) => a.id)); setDdiOpen(false); }}>Acknowledge & override</Button>
          </div>
        </DialogContent>
      </Dialog>

      <SubstituteSheet id={subFor} onClose={() => setSubFor(null)} onPick={(id) => { const old = subFor; setSubFor(null); if (old) setCart((c) => c.filter((l) => l.medicineId !== old)); add(id); }} />

      <Sheet open={!!batchFor} onOpenChange={(o) => !o && setBatchFor(null)}>
        <SheetContent>
          <SheetHeader><SheetTitle className="font-display text-xl">{batchFor && med(batchFor)?.brandName} — batches</SheetTitle></SheetHeader>
          <p className="px-4 text-sm text-muted-foreground">Sorted by expiry. Picking another batch overrides FEFO for this line.</p>
          <div className="divide-y px-4">
            {batchFor && sellableBatches(batches.data ?? [], batchFor).map((b, i) => (
              <button key={b.id} className="flex w-full items-center gap-3 py-3 text-left text-sm hover:bg-muted" onClick={() => { setCart((c) => c.map((l) => l.medicineId === batchFor ? (i === 0 ? { medicineId: l.medicineId, requestedQuantity: l.requestedQuantity } : { ...l, preferredBatchId: b.id }) : l)); setBatchFor(null); }}>
                <span className="num flex-1">#{b.batchNumber}{i === 0 && <span className="ml-2 text-primary">FEFO</span>}</span><span className="num">{b.currentQuantity} u</span><ExpiryBadge date={b.expiryDate} />
              </button>
            ))}
          </div>
        </SheetContent>
      </Sheet>

      <OcrDialog open={ocrOpen} onClose={() => setOcrOpen(false)} onAdd={(list) => { list.forEach(add); setRx(true); setOcrOpen(false); }} />
    </>
  );
}

function SubstituteSheet({ id, onClose, onPick }: { id: string | null; onClose: () => void; onPick: (id: string) => void }) {
  const { data, isLoading } = useQuery({ queryKey: ["subs", id], queryFn: () => api.clinical.substitutes(id!), enabled: !!id });
  return (
    <Sheet open={!!id} onOpenChange={(o) => !o && onClose()}>
      <SheetContent>
        <SheetHeader><SheetTitle className="font-display text-xl">Generic substitutes</SheetTitle></SheetHeader>
        <div className="px-4 text-sm">
          {data?.source && <p className="text-muted-foreground">Same generic & strength as <b className="text-foreground">{data.source.brandName}</b> ({data.genericName} {data.strength}) — {data.source.totalStock} u in stock.</p>}
          {isLoading && <p className="mt-4">Looking…</p>}
          <div className="mt-4 divide-y border-y">
            {data?.substitutes.map((s) => (
              <button key={s.id} onClick={() => onPick(s.id)} className="flex w-full items-center gap-3 py-3 text-left hover:bg-muted">
                <div className="flex-1"><div className="font-medium">{s.brandName}</div><div className="text-xs text-muted-foreground">{s.manufacturer} · {s.totalStock} u</div></div>
                <div className="num text-right"><div>{fmtTk(s.unitPrice)}</div><div className={cn("text-[11px]", s.priceDiff > 0 ? "text-warning" : "text-healthy")}>{s.priceDiff > 0 ? "+" : ""}{s.priceDiff.toFixed(2)}</div></div>
              </button>
            ))}
            {data && data.substitutes.length === 0 && <p className="py-4 text-muted-foreground">No in-stock substitute found.</p>}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function OcrDialog({ open, onClose, onAdd }: { open: boolean; onClose: () => void; onAdd: (ids: string[]) => void }) {
  const scan = useMutation({ mutationFn: (f: File) => api.ocr.scan(f), onError: (e) => toast.error(e.message) });
  const [sel, setSel] = useState<string[]>([]);
  useEffect(() => { if (scan.data) setSel(scan.data.detectedMedicines.filter((d) => d.inStock).map((d) => d.matchedMedicineId)); }, [scan.data]);
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) { onClose(); scan.reset(); } }}>
      <DialogContent>
        <DialogHeader><DialogTitle className="font-display text-2xl">Scan prescription</DialogTitle><DialogDescription>JPG or PNG, up to 5 MB.</DialogDescription></DialogHeader>
        {!scan.data && (
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-sm border border-dashed py-10 text-sm text-muted-foreground hover:bg-muted">
            {scan.isPending ? "Reading handwriting…" : "Drop or choose an image"}
            <input type="file" accept="image/png,image/jpeg" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) { if (f.size > 5 * 1024 * 1024) toast.error("Max 5 MB"); else scan.mutate(f); } }} />
          </label>
        )}
        {scan.data && (
          <>
            <div className="divide-y border-y">
              {scan.data.detectedMedicines.map((d) => (
                <label key={d.matchedMedicineId} className="flex items-center gap-3 py-2.5 text-sm">
                  <Checkbox checked={sel.includes(d.matchedMedicineId)} disabled={!d.inStock} onCheckedChange={(v) => setSel((s) => v ? [...s, d.matchedMedicineId] : s.filter((x) => x !== d.matchedMedicineId))} />
                  <div className="flex-1"><div className="num text-xs text-muted-foreground">“{d.extractedText}”</div><div className="font-medium">{d.brandName} <span className="font-normal text-muted-foreground">{d.genericName}</span></div></div>
                  <span className="num text-xs">{Math.round(d.confidence * 100)}%</span>
                </label>
              ))}
            </div>
            <Button onClick={() => onAdd(sel)} disabled={!sel.length}>Add {sel.length} to bill</Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
