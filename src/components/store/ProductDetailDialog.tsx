import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ShoppingCart, Repeat, ShieldAlert, CheckCircle2, Calendar } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { MedicineArtwork } from "./MedicineArtwork";
import { api } from "@/lib/api";
import { addToCart } from "@/lib/cart";
import { fmtDate, fmtTk } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { StoreProduct } from "@/lib/types";
import { toast } from "sonner";

export function ProductDetailDialog({
  product,
  onClose,
}: {
  product: StoreProduct | null;
  onClose: () => void;
}) {
  const [qty, setQty] = useState(1);
  const subs = useQuery({
    queryKey: ["store", "subs", product?.id],
    queryFn: () => api.clinical.substitutes(product!.id),
    enabled: !!product,
  });

  if (!product) return null;
  const inStock = product.totalStock > 0;

  return (
    <Dialog
      open={!!product}
      onOpenChange={(o) => {
        if (!o) {
          setQty(1);
          onClose();
        }
      }}
    >
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{product.brandName}</DialogTitle>
          <DialogDescription>
            {product.genericName} · {product.strength} · {product.manufacturer}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-6 sm:grid-cols-[200px_1fr]">
          <div className="relative flex items-center justify-center rounded-xl bg-surface-mint p-4">
            {product.discountPercent > 0 && (
              <span className="num absolute left-3 top-3 rounded-md bg-badge-discount px-2 py-0.5 text-[11px] font-bold text-white">
                {product.discountPercent}% OFF
              </span>
            )}
            <MedicineArtwork category={product.category} brandName={product.brandName} strength={product.strength} className="h-36 w-36" />
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-md bg-slate-100 px-2 py-1 font-medium text-slate-700">{product.category}</span>
              <span className="rounded-md bg-slate-100 px-2 py-1 text-slate-600">{product.packSize}</span>
              {product.requiresPrescription ? (
                <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-1 font-medium text-amber-800">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Prescription medicine
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-md bg-accent px-2 py-1 font-medium text-accent-foreground">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  OTC Available
                </span>
              )}
            </div>

            <div className="flex items-baseline gap-2.5">
              <span className="num text-2xl font-bold text-primary">{fmtTk(product.unitPrice)}</span>
              {product.discountPercent > 0 && (
                <span className="num text-sm text-slate-400 line-through">{fmtTk(product.mrpPrice)}</span>
              )}
              <span className="text-xs text-slate-500">per unit</span>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs">
              <div>
                <div className="text-slate-500">Availability</div>
                <div className={cn("num mt-0.5 font-semibold", inStock ? "text-primary" : "text-critical")}>
                  {inStock ? `${product.totalStock} units ready` : "Out of stock"}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Earliest FEFO expiry</div>
                <div className="num mt-0.5 flex items-center gap-1 font-medium text-slate-800">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  {product.nearestExpiry ? fmtDate(product.nearestExpiry) : "—"}
                </div>
              </div>
            </div>

            {inStock ? (
              <div className="flex items-center gap-3">
                <div className="flex items-center rounded-lg border border-slate-200 bg-white">
                  <button
                    type="button"
                    className="px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                  >
                    −
                  </button>
                  <input
                    aria-label="Quantity"
                    className="num w-12 bg-transparent text-center text-sm font-medium outline-none"
                    value={qty}
                    onChange={(e) => setQty(Math.max(1, Math.min(product.totalStock, Number(e.target.value.replace(/\D/g, "")) || 1)))}
                  />
                  <button
                    type="button"
                    className="px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
                    onClick={() => setQty((q) => Math.min(product.totalStock, q + 1))}
                  >
                    +
                  </button>
                </div>
                <Button
                  className="h-10 flex-1 rounded-lg bg-primary text-primary-foreground hover:bg-primary-hover"
                  onClick={() => {
                    addToCart(product, qty);
                    toast.success(`Added ${qty} × ${product.brandName} to cart`);
                    onClose();
                  }}
                >
                  <ShoppingCart className="mr-2 h-4 w-4" />
                  Add to Cart · {fmtTk(product.unitPrice * qty)}
                </Button>
              </div>
            ) : (
              <Button disabled className="w-full">
                Currently Out of Stock
              </Button>
            )}
          </div>
        </div>

        {subs.data && subs.data.substitutes.length > 0 && (
          <div className="mt-2 border-t pt-4">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Repeat className="h-3.5 w-3.5 text-primary" />
              Same-Generic Alternatives in Stock ({product.genericName} {product.strength})
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {subs.data.substitutes.map((s) => (
                <div key={s.id} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs">
                  <div>
                    <div className="font-semibold text-slate-900">{s.brandName}</div>
                    <div className="text-slate-500">{s.manufacturer} · {s.totalStock} in stock</div>
                  </div>
                  <div className="text-right">
                    <div className="num font-semibold text-primary">{fmtTk(s.unitPrice)}</div>
                    <div className={cn("num text-[10px]", s.priceDiff <= 0 ? "text-primary" : "text-warning")}>
                      {s.priceDiff === 0 ? "Same price" : s.priceDiff < 0 ? `${fmtTk(Math.abs(s.priceDiff))} cheaper` : `+${fmtTk(s.priceDiff)}`}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
