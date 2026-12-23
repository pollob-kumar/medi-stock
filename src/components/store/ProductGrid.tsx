import { Button } from "@/components/ui/button";
import { ProductCard } from "./ProductCard";
import type { Category, StoreProduct } from "@/lib/types";

export function ProductGrid({
  items,
  isLoading,
  isError,
  errorMessage,
  onRetry,
  activeCategory,
  searchQuery,
  sort,
  onSortChange,
  onClearFilters,
  cartQtyOf,
  onSelectProduct,
}: {
  items: StoreProduct[];
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string | undefined;
  onRetry: () => void;
  activeCategory: Category | "";
  searchQuery: string;
  sort: string;
  onSortChange: (val: string) => void;
  onClearFilters: () => void;
  cartQtyOf: (id: string) => number;
  onSelectProduct: (p: StoreProduct) => void;
}) {
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          Showing <span className="num font-semibold text-slate-900">{items.length}</span> medicine
          {items.length === 1 ? "" : "s"}
          {activeCategory ? ` in ${activeCategory}` : ""}
          {searchQuery ? ` matching “${searchQuery}”` : ""}
        </p>
        <div className="flex items-center gap-2 text-sm">
          <span className="text-xs text-slate-500">Sort by:</span>
          <select
            aria-label="Sort products"
            value={sort}
            onChange={(e) => onSortChange(e.target.value)}
            className="h-8 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 outline-none focus:border-primary"
          >
            <option value="featured">Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="name_asc">Name: A to Z</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white p-4" />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-8 text-center">
          <p className="font-semibold text-rose-900">Could not load medicines from the backend server</p>
          <p className="mt-1 text-sm text-rose-700">
            {errorMessage ?? "Make sure the Express API server is running on port 5000."}
          </p>
          <Button variant="outline" size="sm" className="mt-4 bg-white" onClick={onRetry}>
            Retry
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white py-16 text-center">
          <p className="font-medium text-slate-900">No medicines match your filters</p>
          <p className="mt-1 text-sm text-slate-500">Try clearing some filters or searching by generic name.</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={onClearFilters}>
            Reset all filters
          </Button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              inCartQty={cartQtyOf(p.id)}
              onSelect={onSelectProduct}
            />
          ))}
        </div>
      )}
    </div>
  );
}
