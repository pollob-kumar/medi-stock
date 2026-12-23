import { Minus, Plus, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { addToCart, setCartQuantity } from "@/lib/cart";
import { fmtTk } from "@/lib/dates";
import { MedicineArtwork } from "./MedicineArtwork";
import { Button } from "@/components/ui/button";
import type { StoreProduct } from "@/lib/types";

export function ProductCard({
  product,
  inCartQty,
  onSelect,
}: {
  product: StoreProduct;
  inCartQty: number;
  onSelect: (p: StoreProduct) => void;
}) {
  const out = product.totalStock <= 0;

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-xs transition-all hover:border-emerald-300 hover:shadow-md">
      {/* Product Artwork Area */}
      <button
        type="button"
        onClick={() => onSelect(product)}
        className="relative flex h-48 w-full items-center justify-center bg-surface-mint p-4 text-left transition-colors group-hover:bg-surface-mint-hover"
      >
        {product.discountPercent > 0 && (
          <span className="num absolute left-3 top-3 rounded-md bg-badge-discount px-2 py-0.5 text-[11px] font-bold text-white shadow-xs">
            {product.discountPercent}% OFF
          </span>
        )}
        <div className="absolute right-3 top-3 flex items-center gap-1">
          {product.requiresPrescription && (
            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
              Rx
            </span>
          )}
          {out ? (
            <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700">
              Out of stock
            </span>
          ) : product.totalStock <= 25 ? (
            <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 ring-1 ring-amber-200">
              Only {product.totalStock} left
            </span>
          ) : null}
        </div>
        <MedicineArtwork
          category={product.category}
          brandName={product.brandName}
          strength={product.strength}
          className="h-36 w-36 transition-transform duration-200 group-hover:scale-105"
        />
      </button>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-4">
        <div className="text-[11px] font-medium text-slate-500">{product.manufacturer}</div>
        <button type="button" onClick={() => onSelect(product)} className="mt-0.5 text-left">
          <h3 className="text-[15px] font-semibold text-slate-900 leading-snug group-hover:text-primary">
            {product.brandName} <span className="font-normal text-slate-600">{product.strength}</span>
          </h3>
        </button>
        <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">
          {product.packSize} · {product.genericName}
        </p>

        <div className="mt-3 flex items-baseline gap-2">
          <span className="num text-lg font-bold text-primary">{fmtTk(product.unitPrice)}</span>
          {product.discountPercent > 0 && (
            <span className="num text-xs text-slate-400 line-through">{fmtTk(product.mrpPrice)}</span>
          )}
        </div>

        <div className="mt-3 pt-1">
          {out ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onSelect(product)}
              className="h-9 w-full rounded-md border-slate-200 text-xs text-slate-600 hover:bg-slate-50"
            >
              Out of Stock · View Substitutes
            </Button>
          ) : inCartQty > 0 ? (
            <div className="flex h-9 items-center justify-between rounded-md border border-primary bg-accent px-2">
              <button
                type="button"
                aria-label={`Decrease ${product.brandName}`}
                onClick={() => setCartQuantity(product.id, inCartQty - 1)}
                className="flex h-7 w-8 items-center justify-center rounded text-accent-foreground hover:bg-emerald-100"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="num text-xs font-semibold text-emerald-900">{inCartQty} in cart</span>
              <button
                type="button"
                aria-label={`Increase ${product.brandName}`}
                onClick={() => setCartQuantity(product.id, inCartQty + 1)}
                className="flex h-7 w-8 items-center justify-center rounded text-accent-foreground hover:bg-emerald-100"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <Button
              size="sm"
              onClick={() => {
                addToCart(product, 1);
                toast.success(`${product.brandName} added to cart`);
              }}
              className="h-9 w-full rounded-md bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
            >
              <ShoppingCart className="mr-1.5 h-3.5 w-3.5" />
              Add to Cart
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
