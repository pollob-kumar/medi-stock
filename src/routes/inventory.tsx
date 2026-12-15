import { createFileRoute } from "@tanstack/react-router";
import { Fragment, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/app/AppShell";
import { ExpiryBadge } from "@/components/app/Expiry";
import { StockInDialog } from "@/components/app/StockInDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { api } from "@/lib/api";
import { fmtDate, fmtTk } from "@/lib/dates";
import { expiryTier } from "@/lib/fefo";
import { daysUntil } from "@/lib/dates";
import { pageHead } from "@/lib/page-head";
import { useUser } from "@/lib/auth";
import { cn } from "@/lib/utils";
import type { Category, Medicine, MedicineWithStock } from "@/lib/types";

export const Route = createFileRoute("/inventory")({
  head: () => pageHead("Medicines", "Master medicine list with every batch, stock level and expiry."),
  component: () => <AppShell><Inventory /></AppShell>,
});

const sel = "h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800 outline-none focus:border-primary";
const cats: Category[] = ["Tablet", "Capsule", "Syrup", "Suspension", "Injection", "Ointment", "Saline"];

function Inventory() {
  const user = useUser();
  const qc = useQueryClient();
  const [f, setF] = useState({ q: "", category: "", manufacturer: "", stock: "", expiry: "" });
  const [open, setOpen] = useState<string | null>(null);
  const [edit, setEdit] = useState<Partial<Medicine> | null>(null);
  const [stockFor, setStockFor] = useState<string | null>(null);
  const { data } = useQuery({ queryKey: ["medicines", { q: f.q, category: f.category, manufacturer: f.manufacturer, stock: f.stock }], queryFn: () => api.medicines.list({ q: f.q, category: f.category, manufacturer: f.manufacturer, stock: f.stock }) });
  const batches = useQuery({ queryKey: ["batches", {}], queryFn: () => api.batches.list() });
  const all = useQuery({ queryKey: ["medicines", {}], queryFn: () => api.medicines.list() });
  const makers = [...new Set(all.data?.data.map((m) => m.manufacturer))].sort();
  const rows = (data?.data ?? []).filter((m) => !f.expiry || (batches.data ?? []).some((b) => b.medicineId === m.id && b.currentQuantity > 0 && expiryTier(daysUntil(b.expiryDate)) === f.expiry));
  const remove = useMutation({ mutationFn: (id: string) => api.medicines.remove(id), onSuccess: () => { qc.invalidateQueries(); toast.success("Medicine deactivated"); } });
  const isAdmin = user?.role === "ADMIN";

  return (
    <>
      <PageHeader eyebrow="Inventory" title="Medicines" note="Open a row to see every batch held for that medicine.">
        <Button variant="outline" onClick={() => setStockFor("")}>Receive batch</Button>
        {isAdmin && <Button onClick={() => setEdit({ category: "Tablet" })}>Add medicine</Button>}
      </PageHeader>
      <div className="mb-4 flex flex-wrap gap-2">
        <Input className="w-64 bg-white" placeholder="Search brand, generic, barcode" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
        <select className={sel} value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}><option value="">All forms</option>{cats.map((c) => <option key={c}>{c}</option>)}</select>
        <select className={sel} value={f.manufacturer} onChange={(e) => setF({ ...f, manufacturer: e.target.value })}><option value="">All manufacturers</option>{makers.map((c) => <option key={c}>{c}</option>)}</select>
        <select className={sel} value={f.stock} onChange={(e) => setF({ ...f, stock: e.target.value })}><option value="">Any stock</option><option value="low">Low (≤ reorder)</option><option value="out">Out of stock</option></select>
        <select className={sel} value={f.expiry} onChange={(e) => setF({ ...f, expiry: e.target.value })}><option value="">Any expiry</option><option value="D30">≤ 30 days</option><option value="D60">31–60 days</option><option value="D90">61–90 days</option><option value="EXPIRED">Expired</option></select>
      </div>
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full min-w-[880px] text-sm">
          <thead><tr className="border-b border-slate-200 bg-slate-50/80 text-left"><th className="w-8 pl-3" />{["Brand", "Generic · strength", "Form", "Manufacturer", "Stock", "Nearest expiry", "MRP", ""].map((h) => <th key={h} className="eyebrow py-2.5 pr-3">{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((m: MedicineWithStock) => (
              <Fragment key={m.id}>
                <tr className="cursor-pointer border-b hover:bg-muted/60" onClick={() => setOpen(open === m.id ? null : m.id)}>
                  <td><ChevronRight className={cn("h-4 w-4 text-muted-foreground transition-transform", open === m.id && "rotate-90")} /></td>
                  <td className="py-2.5 pr-3 font-medium">{m.brandName}</td>
                  <td className="pr-3 text-muted-foreground">{m.genericName} · {m.strength}</td>
                  <td className="pr-3">{m.category}</td>
                  <td className="pr-3">{m.manufacturer}</td>
                  <td className={cn("num pr-3", m.totalStock === 0 ? "text-critical" : m.totalStock <= m.reorderLevel && "text-warning")}>{m.totalStock}<span className="text-muted-foreground"> / {m.reorderLevel}</span></td>
                  <td className="pr-3">{m.nearestExpiry ? <ExpiryBadge date={m.nearestExpiry} /> : "—"}</td>
                  <td className="num pr-3">{fmtTk(m.unitPrice)}</td>
                  <td className="whitespace-nowrap text-right" onClick={(e) => e.stopPropagation()}>
                    {isAdmin && <><button className="text-primary hover:underline" onClick={() => setEdit(m)}>Edit</button><span className="mx-2 text-border">|</span><button className="text-critical hover:underline" onClick={() => confirm(`Deactivate ${m.brandName}?`) && remove.mutate(m.id)}>Remove</button></>}
                  </td>
                </tr>
                {open === m.id && (
                  <tr className="bg-muted/50"><td /><td colSpan={8} className="py-3 pr-3">
                    <table className="w-full text-xs">
                      <thead><tr className="text-left text-muted-foreground">{["Batch", "Mfg", "Expiry", "Trade ৳", "MRP ৳", "Units", "Shelf", "Status"].map((h) => <th key={h} className="pb-1 font-normal">{h}</th>)}</tr></thead>
                      <tbody className="num">
                        {(batches.data ?? []).filter((b) => b.medicineId === m.id).map((b) => (
                          <tr key={b.id} className="border-t border-border/70"><td className="py-1.5">{b.batchNumber}</td><td>{fmtDate(b.mfgDate)}</td><td><span className="mr-2">{fmtDate(b.expiryDate)}</span><ExpiryBadge date={b.expiryDate} /></td><td>{b.purchaseUnitPrice.toFixed(2)}</td><td>{b.sellingPrice.toFixed(2)}</td><td>{b.currentQuantity}/{b.initialQuantity}</td><td>{b.shelfLocation}</td><td>{b.status}</td></tr>
                        ))}
                      </tbody>
                    </table>
                    <Button size="sm" variant="outline" className="mt-2" onClick={() => setStockFor(m.id)}>Restock this medicine</Button>
                  </td></tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">No medicine matches these filters.</p>}
      </div>
      {edit && <MedicineDialog value={edit} onClose={() => setEdit(null)} />}
      {stockFor !== null && <StockInDialog open onClose={() => setStockFor(null)} {...(stockFor ? { medicineId: stockFor } : {})} />}
    </>
  );
}

function MedicineDialog({ value, onClose }: { value: Partial<Medicine>; onClose: () => void }) {
  const qc = useQueryClient();
  const [v, setV] = useState<Partial<Medicine>>(value);
  const field = (k: keyof Medicine, label: string, num = false) => <div className="space-y-1"><Label>{label}</Label><Input required={k === "brandName" || k === "genericName"} value={String(v[k] ?? "")} onChange={(e) => setV({ ...v, [k]: num ? Number(e.target.value) || 0 : e.target.value })} /></div>;
  const save = useMutation({ mutationFn: () => (v.id ? api.medicines.update(v.id, v) : api.medicines.create(v)), onSuccess: () => { qc.invalidateQueries(); toast.success("Saved"); onClose(); }, onError: (e) => toast.error(e.message) });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle className="font-display text-2xl">{v.id ? "Edit medicine" : "Add medicine"}</DialogTitle></DialogHeader>
        <form className="grid grid-cols-2 gap-3" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
          {field("brandName", "Brand name")}{field("genericName", "Generic name")}{field("strength", "Strength")}
          <div className="space-y-1"><Label>Form</Label><select className={sel + " w-full"} value={v.category} onChange={(e) => setV({ ...v, category: e.target.value as Category })}>{cats.map((c) => <option key={c}>{c}</option>)}</select></div>
          {field("manufacturer", "Manufacturer")}{field("barcode", "Barcode")}{field("purchasePrice", "Trade price ৳", true)}{field("unitPrice", "MRP ৳", true)}{field("reorderLevel", "Reorder level", true)}{field("shelfLocation", "Shelf")}{field("packSize", "Pack label")}{field("discountPercent", "Discount %", true)}
          <label className="col-span-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={!!v.requiresPrescription} onChange={(e) => setV({ ...v, requiresPrescription: e.target.checked })} />Requires prescription (Rx)</label>
          <div className="col-span-2 flex justify-end gap-2"><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" disabled={save.isPending}>Save</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
