import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { StorefrontShell } from "@/components/store/StorefrontShell";
import { StoreHeroBanner } from "@/components/store/StoreHeroBanner";
import { DEFAULT_STORE_FILTERS, StoreFilterSidebar, type StoreFilterState } from "@/components/store/StoreFilterSidebar";
import { ProductGrid } from "@/components/store/ProductGrid";
import { ProductDetailDialog } from "@/components/store/ProductDetailDialog";
import { api } from "@/lib/api";
import { useCart } from "@/lib/cart";
import { pageHead } from "@/lib/page-head";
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
  head: () =>
    pageHead(
      "MediStock Store",
      "Order medicines online, pay directly, and pick up your packed packet without waiting in line.",
    ),
  component: StorefrontHome,
});

function StorefrontHome() {
  const searchParams = Route.useSearch();
  const cart = useCart();

  const [q, setQ] = useState(searchParams.q ?? "");
  const [sort, setSort] = useState("featured");
  const [draft, setDraft] = useState<StoreFilterState>({
    ...DEFAULT_STORE_FILTERS,
    category: searchParams.category ?? "",
  });
  const [applied, setApplied] = useState<StoreFilterState>({
    ...DEFAULT_STORE_FILTERS,
    category: searchParams.category ?? "",
  });
  const [mobileFilters, setMobileFilters] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<StoreProduct | null>(null);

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
    setDraft(DEFAULT_STORE_FILTERS);
    setApplied(DEFAULT_STORE_FILTERS);
    setQ("");
    setSort("featured");
  };

  const cartQtyOf = (id: string) => cart.find((i) => i.medicineId === id)?.quantity ?? 0;
  const items = products.data?.data ?? [];

  return (
    <StorefrontShell
      searchValue={q}
      onSearchChange={setQ}
      activeCategory={applied.category}
      onCategorySelect={handleCategoryFromNav}
    >
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <StoreHeroBanner />

        <div className="grid gap-6 lg:grid-cols-[248px_1fr] lg:items-start">
          <StoreFilterSidebar
            draft={draft}
            setDraft={setDraft}
            manufacturers={manufacturers}
            onApply={applyFilters}
            onClear={clearFilters}
            mobileOpen={mobileFilters}
            onToggleMobile={() => setMobileFilters((v) => !v)}
            resultCount={items.length}
          />

          <ProductGrid
            items={items}
            isLoading={products.isLoading}
            isError={products.isError}
            errorMessage={products.error?.message}
            onRetry={() => products.refetch()}
            activeCategory={applied.category}
            searchQuery={q}
            sort={sort}
            onSortChange={setSort}
            onClearFilters={clearFilters}
            cartQtyOf={cartQtyOf}
            onSelectProduct={setSelectedProduct}
          />
        </div>
      </div>

      <ProductDetailDialog product={selectedProduct} onClose={() => setSelectedProduct(null)} />
    </StorefrontShell>
  );
}
