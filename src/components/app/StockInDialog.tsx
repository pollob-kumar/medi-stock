import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { daysUntil, DAY } from "@/lib/dates";

const sel = "h-9 w-full rounded-sm border border-input bg-background px-2 text-sm";
export function StockInDialog({ open, onClose, medicineId }: { open: boolean; onClose: () => void; medicineId?: string }) {
  const qc = useQueryClient();
  const meds = useQuery({ queryKey: ["medicines", {}], queryFn: () => api.medicines.list() });
  const sups = useQuery({ queryKey: ["suppliers"], queryFn: api.suppliers.list });
  const [f, setF] = useState({ medicineId: medicineId ?? "", batchNumber: "", mfgDate: "", expiryDate: "", supplierId: "", quantity: "", purchaseUnitPrice: "", sellingPrice: "", shelfLocation: "" });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const shelfLife = f.mfgDate && f.expiryDate ? Math.round((new Date(f.expiryDate).getTime() - new Date(f.mfgDate).getTime()) / DAY) : null;
  const remaining = f.expiryDate ? daysUntil(f.expiryDate) : null;
  const m = useMutation({
    mutationFn: () => api.batches.stockIn({ ...f, medicineId: f.medicineId || medicineId, quantity: Number(f.quantity), purchaseUnitPrice: Number(f.purchaseUnitPrice) || undefined, sellingPrice: Number(f.sellingPrice) || undefined }),
    onSuccess: (b) => { qc.invalidateQueries(); toast.success(`Batch ${b.batchNumber} received`); onClose(); },
    onError: (e) => toast.error(e.message),
  });
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle className="font-display text-2xl">Receive batch</DialogTitle></DialogHeader>
        <form className="grid grid-cols-2 gap-3" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
          <div className="col-span-2 space-y-1"><Label>Medicine</Label><select required className={sel} value={f.medicineId || medicineId || ""} onChange={set("medicineId")}><option value="">Select…</option>{meds.data?.data.map((x) => <option key={x.id} value={x.id}>{x.brandName} — {x.genericName} {x.strength}</option>)}</select></div>
          <div className="space-y-1"><Label>Batch no.</Label><Input required value={f.batchNumber} onChange={set("batchNumber")} placeholder="SQ-2026A12" /></div>
          <div className="space-y-1"><Label>Supplier</Label><select className={sel} value={f.supplierId} onChange={set("supplierId")}><option value="">—</option>{sups.data?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
          <div className="space-y-1"><Label>Mfg date</Label><Input type="date" value={f.mfgDate} onChange={set("mfgDate")} /></div>
          <div className="space-y-1"><Label>Expiry date</Label><Input type="date" required value={f.expiryDate} onChange={set("expiryDate")} /></div>
          <div className="space-y-1"><Label>Quantity (units)</Label><Input required inputMode="numeric" value={f.quantity} onChange={set("quantity")} /></div>
          <div className="space-y-1"><Label>Shelf location</Label><Input value={f.shelfLocation} onChange={set("shelfLocation")} placeholder="R2-S3" /></div>
          <div className="space-y-1"><Label>Trade price ৳</Label><Input inputMode="decimal" value={f.purchaseUnitPrice} onChange={set("purchaseUnitPrice")} /></div>
          <div className="space-y-1"><Label>MRP ৳</Label><Input inputMode="decimal" value={f.sellingPrice} onChange={set("sellingPrice")} /></div>
          <div className="num col-span-2 rounded-sm bg-muted px-3 py-2 text-xs text-muted-foreground">
            Shelf life: {shelfLife !== null ? `${shelfLife} days` : "—"} · Remaining: {remaining !== null ? <span className={remaining < 90 ? "text-critical" : ""}>{remaining} days</span> : "—"}
          </div>
          <div className="col-span-2 flex justify-end gap-2"><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" disabled={m.isPending}>Receive</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
