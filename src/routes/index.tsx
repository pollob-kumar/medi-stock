import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Filter, ShoppingCart, PackageCheck, SlidersHorizontal, ArrowRight, Plus, Minus } from "lucide-react";
import { toast } from "sonner";
import { StorefrontShell } from "@/components/store/StorefrontShell";
import { MedicineArtwork } from "@/components/store/MedicineArtwork";
import { ProductDetailDialog } from "@/components/store/ProductDetailDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { api } from "@/lib/api";
import { addToCart, setCartQuantity, useCart } from "@/lib/cart";
import { fmtTk } from "@/lib/dates";
import { pageHead } from "@/lib/page-head";
import { cn } from "@/lib/utils";
import type { Category, StoreProduct } from "@/lib/types";

type StoreSearch = {
  q?: string;
  category?: Category | "";
};

export const Route = createFileRoute("/")({
  validateSearch: (s: Record<string, unknown>): StoreSearch => ({
    ...(typeof s["q"] === "string" && s["q"] ? { q: s["q"] } : {}),
    ...(typeof s["category"] === "string" && s["category"] ? { category: s["category"] as Category } : {}),
  }),
  head: () => pageHead("MediStock Store", "Order medicines online, pay directly, and pick up your packed packet without waiting in line."),
  component: StorefrontHome,
});

const CATEGORIES: Category[] = ["Tablet", "Capsule", "Syrup", "Suspension", "Injection", "Ointment", "Saline"];

type FilterState = {
  category: Category | "";
  manufacturer: string;
  minPrice: string;
  maxPrice: string;
  inStock: boolean;
  discounted: boolean;
  rxOnly: boolean;
};

const DEFAULT_FILTERS: FilterState = {
  category: "",
  manufacturer: "",
  minPrice: "",
  maxPrice: "",
  inStock: false,
  discounted: false,
  rxOnly: false,
};

function StorefrontHome() {
  const searchParams = Route.useSearch();
  const cart = useCart();

  const [q, setQ] = useState(searchParams.q ?? "");
  const [sort, setSort] = useState("featured");
  const [draft, setDraft] = useState<FilterState>({
    ...DEFAULT_FILTERS,
    category: searchParams.category ?? "",
  });
  const [applied, setApplied] = useState<FilterState>({
    ...DEFAULT_FILTERS,
    category: searchParams.category ?? "",
  });
  const [mobileFilters, setMobileFilters] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<StoreProduct | null>(null);

  // Full catalog query for manufacturer dropdown
  const allCatalog = useQuery({
    queryKey: ["store", "medicines", "all"],
    queryFn: () => api.store.medicines({ limit: 200 }),
  });

  const manufacturers = useMemo(() => {
    const set = new Set((allCatalog.data?.data ?? []).map((m) => m.manufacturer).filter(Boolean));
    return [...set].sort();
  }, [allCatalog.data]);

  const products = useQuery({
    queryKey: ["store", "medicines", q, applied, sort],
    queryFn: () =>
      api.store.medicines({
        q: q || undefined,
        category: applied.category || undefined,
        manufacturer: applied.manufacturer || undefined,
        minPrice: applied.minPrice || undefined,
        maxPrice: applied.maxPrice || undefined,
        inStock: applied.inStock ? "true" : undefined,
        discounted: applied.discounted ? "true" : undefined,
        rx: applied.rxOnly ? "true" : undefined,
        sort,
        limit: 120,
      }),
  });

  const handleCategoryFromNav = (cat: Category | "") => {
    setDraft((d) => ({ ...d, category: cat }));
    setApplied((a) => ({ ...a, category: cat }));
  };

  const applyFilters = (e?: React.FormEvent) => {
    e?.preventDefault();
    setApplied(draft);
    setMobileFilters(false);
  };

  const clearFilters = () => {
    setDraft(DEFAULT_FILTERS);
    setApplied(DEFAULT_FILTERS);
    setQ("");
    setSort("featured");
  };

  const cartQtyOf = (id: string) => cart.find((i) => i.medicineId === id)?.quantity ?? 0;

  const filterForm = (
    <form onSubmit={applyFilters} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="filter-cat" className="text-xs font-semibold text-slate-700">
          Category
        </label>
        <select
          id="filter-cat"
          value={draft.category}
          onChange={(e) => setDraft({ ...draft, category: e.target.value as Category | "" })}
          className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-sm text-slate-800 outline-none focus:border-emerald-600"
        >
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="filter-brand" className="text-xs font-semibold text-slate-700">
          Brand
        </label>
        <select
          id="filter-brand"
          value={draft.manufacturer}
          onChange={(e) => setDraft({ ...draft, manufacturer: e.target.value })}
          className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-sm text-slate-800 outline-none focus:border-emerald-600"
        >
          <option value="">All brands</option>
          {manufacturers.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <span className="text-xs font-semibold text-slate-700">Price (৳)</span>
        <div className="grid grid-cols-2 gap-2">
          <Input
            type="number"
            min={0}
            placeholder="Min"
            value={draft.minPrice}
            onChange={(e) => setDraft({ ...draft, minPrice: e.target.value })}
            className="h-9 bg-white text-sm"
          />
          <Input
            type="number"
            min={0}
            placeholder="Max"
            value={draft.maxPrice}
            onChange={(e) => setDraft({ ...draft, maxPrice: e.target.value })}
            className="h-9 bg-white text-sm"
          />
        </div>
      </div>

      <div className="space-y-2.5 pt-1 text-sm text-slate-700">
        <label className="flex cursor-pointer items-center gap-2">
          <Checkbox
            checked={draft.inStock}
            onCheckedChange={(v) => setDraft({ ...draft, inStock: !!v })}
          />
          <span>In stock only</span>
        </label>
        <label className="flex cursor-pointer items-center gap-2">
          <Checkbox
            checked={draft.discounted}
            onCheckedChange={(v) => setDraft({ ...draft, discounted: !!v })}
          />
          <span>Discounted only</span>
        </label>
        <label className="flex cursor-pointer items-center gap-2">
          <Checkbox
            checked={draft.rxOnly}
            onCheckedChange={(v) => setDraft({ ...draft, rxOnly: !!v })}
          />
          <span>Prescription medicines</span>
        </label>
      </div>

      <div className="space-y-2 pt-2">
        <Button type="submit" className="h-9 w-full rounded-md bg-[#059669] text-white hover:bg-[#047857]">
          Apply Filters
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={clearFilters}
          className="h-9 w-full rounded-md border-slate-200 text-slate-600 hover:bg-slate-50"
        >
          Clear
        </Button>
      </div>
    </form>
  );

  const items = products.data?.data ?? [];

  return (
    <StorefrontShell
      searchValue={q}
      onSearchChange={setQ}
      activeCategory={applied.category}
      onCategorySelect={handleCategoryFromNav}
    >
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {/* Express Pickup Banner */}
        <section className="mb-6 flex flex-col justify-between gap-4 rounded-xl border border-emerald-200 bg-gradient-to-r from-emerald-900 via-emerald-800 to-[#059669] px-5 py-4 text-white shadow-sm sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/15 sm:flex">
              <PackageCheck className="h-5 w-5 text-emerald-100" />
            </div>
            <div>
              <h1 className="font-display text-lg font-semibold leading-snug sm:text-xl">
                Skip the pharmacy line — order & pay online, pick up packed
              </h1>
              <p className="mt-0.5 text-xs text-emerald-100/90 sm:text-sm">
                Order your medicines right here and pay via bKash, Nagad or Card. MediStock packs your FEFO-verified packet before you arrive.
              </p>
            </div>
          </div>
          <Button
            asChild
            size="sm"
            className="shrink-0 bg-white text-emerald-900 hover:bg-emerald-50"
          >
            <Link to="/orders">
              Track Pickup Token
              <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
            </Link>
          </Button>
        </section>

        {/* Mobile Filter Toggle */}
        <div className="mb-4 flex items-center justify-between gap-3 lg:hidden">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setMobileFilters((v) => !v)}
            className="bg-white"
          >
            <SlidersHorizontal className="mr-1.5 h-4 w-4" />
            {mobileFilters ? "Hide Filters" : "Filters"}
          </Button>
          <span className="text-xs text-slate-500">{items.length} medicines</span>
        </div>

        {mobileFilters && (
          <div className="mb-5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:hidden">
            {filterForm}
          </div>
        )}

        {/* Main 2-column Shop Grid matching screenshot */}
        <div className="grid gap-6 lg:grid-cols-[248px_1fr] lg:items-start">
          {/* Left Filters Sidebar */}
          <aside className="sticky top-28 hidden rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:block">
            <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Filter className="h-4 w-4 text-[#059669]" />
              <h2 className="text-sm font-semibold text-slate-900">Filters</h2>
            </div>
            {filterForm}
          </aside>

          {/* Right Product Grid */}
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-slate-600">
                Showing <span className="num font-semibold text-slate-900">{items.length}</span> medicine{items.length === 1 ? "" : "s"}
                {applied.category ? ` in ${applied.category}` : ""}
                {q ? ` matching “${q}”` : ""}
              </p>
              <div className="flex items-center gap-2 text-sm">
                <span className="text-xs text-slate-500">Sort by:</span>
                <select
                  aria-label="Sort products"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  className="h-8 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 outline-none focus:border-emerald-600"
                >
                  <option value="featured">Featured</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="name_asc">Name: A to Z</option>
                </select>
              </div>
            </div>

            {products.isLoading ? (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white p-4" />
                ))}
              </div>
            ) : products.isError ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-8 text-center">
                <p className="font-semibold text-rose-900">Could not load medicines from the backend server</p>
                <p className="mt-1 text-sm text-rose-700">{products.error?.message ?? "Make sure the Express API server is running on port 5000."}</p>
                <Button variant="outline" size="sm" className="mt-4 bg-white" onClick={() => products.refetch()}>
                  Retry
                </Button>
              </div>
            ) : items.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white py-16 text-center">
                <p className="font-medium text-slate-900">No medicines match your filters</p>
                <p className="mt-1 text-sm text-slate-500">Try clearing some filters or searching by generic name.</p>
                <Button variant="outline" size="sm" className="mt-4" onClick={clearFilters}>
                  Reset all filters
                </Button>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((p) => {
                  const inCartQty = cartQtyOf(p.id);
                  const out = p.totalStock <= 0;
                  return (
                    <article
                      key={p.id}
                      className="group flex flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-xs transition-all hover:border-emerald-300 hover:shadow-md"
                    >
                      {/* Product Artwork Area */}
                      <button
                        type="button"
                        onClick={() => setSelectedProduct(p)}
                        className="relative flex h-48 w-full items-center justify-center bg-[#EFF6F3] p-4 text-left transition-colors group-hover:bg-[#E6F3EE]"
                      >
                        {p.discountPercent > 0 && (
                          <span className="num absolute left-3 top-3 rounded-md bg-[#E11D48] px-2 py-0.5 text-[11px] font-bold text-white shadow-xs">
                            {p.discountPercent}% OFF
                          </span>
                        )}
                        <div className="absolute right-3 top-3 flex items-center gap-1">
                          {p.requiresPrescription && (
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                              Rx
                            </span>
                          )}
                          {out ? (
                            <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700">
                              Out of stock
                            </span>
                          ) : p.totalStock <= 25 ? (
                            <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 ring-1 ring-amber-200">
                              Only {p.totalStock} left
                            </span>
                          ) : null}
                        </div>
                        <MedicineArtwork
                          category={p.category}
                          brandName={p.brandName}
                          strength={p.strength}
                          className="h-36 w-36 transition-transform duration-200 group-hover:scale-105"
                        />
                      </button>

                      {/* Card Body */}
                      <div className="flex flex-1 flex-col p-4">
                        <div className="text-[11px] font-medium text-slate-500">{p.manufacturer}</div>
                        <button
                          type="button"
                          onClick={() => setSelectedProduct(p)}
                          className="mt-0.5 text-left"
                        >
                          <h3 className="text-[15px] font-semibold text-slate-900 leading-snug group-hover:text-[#059669]">
                            {p.brandName} <span className="font-normal text-slate-600">{p.strength}</span>
                          </h3>
                        </button>
                        <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">
                          {p.packSize} · {p.genericName}
                        </p>

                        <div className="mt-3 flex items-baseline gap-2">
                          <span className="num text-lg font-bold text-[#059669]">{fmtTk(p.unitPrice)}</span>
                          {p.discountPercent > 0 && (
                            <span className="num text-xs text-slate-400 line-through">{fmtTk(p.mrpPrice)}</span>
                          )}
                        </div>

                        <div className="mt-3 pt-1">
                          {out ? (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedProduct(p)}
                              className="h-9 w-full rounded-md border-slate-200 text-xs text-slate-600 hover:bg-slate-50"
                            >
                              Out of Stock · View Substitutes
                            </Button>
                          ) : inCartQty > 0 ? (
                            <div className="flex h-9 items-center justify-between rounded-md border border-emerald-600 bg-emerald-50 px-2">
                              <button
                                type="button"
                                aria-label={`Decrease ${p.brandName}`}
                                onClick={() => setCartQuantity(p.id, inCartQty - 1)}
                                className="flex h-7 w-8 items-center justify-center rounded text-emerald-800 hover:bg-emerald-100"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="num text-xs font-semibold text-emerald-900">
                                {inCartQty} in cart
                              </span>
                              <button
                                type="button"
                                aria-label={`Increase ${p.brandName}`}
                                onClick={() => setCartQuantity(p.id, inCartQty + 1)}
                                className="flex h-7 w-8 items-center justify-center rounded text-emerald-800 hover:bg-emerald-100"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : (
                            <Button
                              size="sm"
                              onClick={() => {
                                addToCart(p, 1);
                                toast.success(`${p.brandName} added to cart`);
                              }}
                              className="h-9 w-full rounded-md bg-[#059669] text-xs font-semibold text-white hover:bg-[#047857]"
                            >
                              <ShoppingCart className="mr-1.5 h-3.5 w-3.5" />
                              Add to Cart
                            </Button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <ProductDetailDialog product={selectedProduct} onClose={() => setSelectedProduct(null)} />
    </StorefrontShell>
  );
}
