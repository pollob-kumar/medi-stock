import { Filter, SlidersHorizontal } from "lucide-react";
import { STORE_CONFIG } from "@/config/site.config";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import type { Category } from "@/lib/types";

export type StoreFilterState = {
  category: Category | "";
  manufacturer: string;
  minPrice: string;
  maxPrice: string;
  inStock: boolean;
  discounted: boolean;
  rxOnly: boolean;
};

export const DEFAULT_STORE_FILTERS: StoreFilterState = {
  category: "",
  manufacturer: "",
  minPrice: "",
  maxPrice: "",
  inStock: false,
  discounted: false,
  rxOnly: false,
};

function FilterForm({
  draft,
  setDraft,
  manufacturers,
  onApply,
  onClear,
}: {
  draft: StoreFilterState;
  setDraft: (next: StoreFilterState) => void;
  manufacturers: string[];
  onApply: (e?: React.FormEvent) => void;
  onClear: () => void;
}) {
  const f = STORE_CONFIG.filters;
  return (
    <form onSubmit={onApply} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="filter-cat" className="text-xs font-semibold text-slate-700">
          {f.categoryLabel}
        </label>
        <select
          id="filter-cat"
          value={draft.category}
          onChange={(e) => setDraft({ ...draft, category: e.target.value as Category | "" })}
          className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-sm text-slate-800 outline-none focus:border-primary"
        >
          <option value="">{f.allCategoriesLabel}</option>
          {STORE_CONFIG.productCategories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="filter-brand" className="text-xs font-semibold text-slate-700">
          {f.brandLabel}
        </label>
        <select
          id="filter-brand"
          value={draft.manufacturer}
          onChange={(e) => setDraft({ ...draft, manufacturer: e.target.value })}
          className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-sm text-slate-800 outline-none focus:border-primary"
        >
          <option value="">{f.allBrandsLabel}</option>
          {manufacturers.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <span className="text-xs font-semibold text-slate-700">{f.priceLabel}</span>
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
          <span>{f.inStockLabel}</span>
        </label>
        <label className="flex cursor-pointer items-center gap-2">
          <Checkbox
            checked={draft.discounted}
            onCheckedChange={(v) => setDraft({ ...draft, discounted: !!v })}
          />
          <span>{f.discountedLabel}</span>
        </label>
        <label className="flex cursor-pointer items-center gap-2">
          <Checkbox
            checked={draft.rxOnly}
            onCheckedChange={(v) => setDraft({ ...draft, rxOnly: !!v })}
          />
          <span>{f.rxOnlyLabel}</span>
        </label>
      </div>

      <div className="space-y-2 pt-2">
        <Button type="submit" className="h-9 w-full rounded-md bg-primary text-primary-foreground hover:bg-primary-hover">
          {f.applyLabel}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={onClear}
          className="h-9 w-full rounded-md border-slate-200 text-slate-600 hover:bg-slate-50"
        >
          {f.clearLabel}
        </Button>
      </div>
    </form>
  );
}

export function StoreFilterSidebar({
  draft,
  setDraft,
  manufacturers,
  onApply,
  onClear,
  mobileOpen,
  onToggleMobile,
  resultCount,
}: {
  draft: StoreFilterState;
  setDraft: (next: StoreFilterState) => void;
  manufacturers: string[];
  onApply: (e?: React.FormEvent) => void;
  onClear: () => void;
  mobileOpen: boolean;
  onToggleMobile: () => void;
  resultCount: number;
}) {
  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3 lg:hidden">
        <Button variant="outline" size="sm" onClick={onToggleMobile} className="bg-white">
          <SlidersHorizontal className="mr-1.5 h-4 w-4" />
          {mobileOpen ? "Hide Filters" : STORE_CONFIG.filters.title}
        </Button>
        <span className="text-xs text-slate-500">{resultCount} medicines</span>
      </div>

      {mobileOpen && (
        <div className="mb-5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:hidden">
          <FilterForm
            draft={draft}
            setDraft={setDraft}
            manufacturers={manufacturers}
            onApply={onApply}
            onClear={onClear}
          />
        </div>
      )}

      <aside className="sticky top-28 hidden rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:block">
        <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
          <Filter className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold text-slate-900">{STORE_CONFIG.filters.title}</h2>
        </div>
        <FilterForm
          draft={draft}
          setDraft={setDraft}
          manufacturers={manufacturers}
          onApply={onApply}
          onClear={onClear}
        />
      </aside>
    </>
  );
}
