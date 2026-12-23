import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useState } from "react";
import { LogOut, PackageCheck, Search, ShoppingCart, Store, User as UserIcon } from "lucide-react";
import { api } from "@/lib/api";
import { setSession, useUser } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/shared/BrandLogo";
import { STORE_CATEGORY_NAV } from "@/config/navigation.config";
import { SITE_BRAND, SITE_ROUTES, STORE_CONFIG } from "@/config/site.config";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Category } from "@/lib/types";

export function StoreHeader({
  searchValue = "",
  onSearchChange,
  activeCategory = "",
  onCategorySelect,
  onOpenCart,
  onOpenHowPickup,
}: {
  searchValue?: string;
  onSearchChange?: ((q: string) => void) | undefined;
  activeCategory?: Category | "";
  onCategorySelect?: ((cat: Category | "") => void) | undefined;
  onOpenCart: () => void;
  onOpenHowPickup: () => void;
}) {
  const user = useUser();
  const cart = useCart();
  const navigate = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [localQ, setLocalQ] = useState(searchValue);

  const totalItems = cart.reduce((s, i) => s + i.quantity, 0);
  const q = onSearchChange ? searchValue : localQ;

  const handleSearch = (val: string) => {
    if (onSearchChange) onSearchChange(val);
    else setLocalQ(val);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (path !== SITE_ROUTES.home) {
      navigate({ to: SITE_ROUTES.home, search: q.trim() ? { q: q.trim() } : {} });
    }
  };

  const handleCatClick = (cat: Category | "") => {
    if (onCategorySelect && path === SITE_ROUTES.home) {
      onCategorySelect(cat);
    } else {
      navigate({ to: SITE_ROUTES.home, search: cat ? { category: cat } : {} });
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-emerald-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
        <BrandLogo to={SITE_ROUTES.home} subtitle={SITE_BRAND.storeSubtitle} />

        {/* Search */}
        <form onSubmit={handleSearchSubmit} className="relative order-3 w-full md:order-2 md:mx-4 md:flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder={STORE_CONFIG.searchPlaceholder}
            className="h-10 rounded-full border-slate-200 bg-slate-50/80 pl-10 pr-4 text-sm focus-visible:bg-white focus-visible:ring-primary"
          />
        </form>

        {/* Right actions */}
        <div className="order-2 ml-auto flex items-center gap-2 md:order-3 md:ml-0">
          {!user ? (
            <>
              <Button variant="outline" size="sm" asChild className="rounded-lg border-slate-200 bg-white text-slate-700 hover:bg-slate-50">
                <Link to={SITE_ROUTES.login}>
                  <UserIcon className="mr-1.5 h-3.5 w-3.5" />
                  {STORE_CONFIG.loginLabel}
                </Link>
              </Button>
              <Button size="sm" asChild className="rounded-lg bg-primary text-primary-foreground hover:bg-primary-hover">
                <Link to={SITE_ROUTES.signup}>{STORE_CONFIG.signupLabel}</Link>
              </Button>
            </>
          ) : (
            <>
              {(user.role === "ADMIN" || user.role === "PHARMACIST") && (
                <Button
                  variant="outline"
                  size="sm"
                  asChild
                  className="hidden sm:inline-flex rounded-lg border-emerald-200 bg-accent text-accent-foreground hover:bg-emerald-100"
                >
                  <Link to={user.role === "ADMIN" ? SITE_ROUTES.dashboard : SITE_ROUTES.pos}>
                    <Store className="mr-1.5 h-3.5 w-3.5" />
                    {STORE_CONFIG.staffPanelLabel}
                  </Link>
                </Button>
              )}
              <Button variant="outline" size="sm" asChild className="rounded-lg border-slate-200 bg-white text-slate-700 hover:bg-slate-50">
                <Link to={SITE_ROUTES.orders}>
                  <PackageCheck className="mr-1.5 h-3.5 w-3.5 text-primary" />
                  <span className="hidden sm:inline">{STORE_CONFIG.myOrdersLabel}</span>
                  <span className="sm:hidden">Orders</span>
                </Link>
              </Button>
              <div className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs md:flex">
                <span className="font-medium text-slate-800 max-w-[110px] truncate">{user.name}</span>
                <button
                  type="button"
                  aria-label="Sign out"
                  title="Sign out"
                  onClick={() => {
                    api.auth.logout().catch(() => {});
                    setSession(null, null);
                  }}
                  className="text-slate-400 hover:text-critical"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            </>
          )}

          <Button
            size="sm"
            onClick={onOpenCart}
            className="relative rounded-lg bg-primary px-3.5 text-primary-foreground hover:bg-primary-hover"
          >
            <ShoppingCart className="mr-1.5 h-4 w-4" />
            <span>{STORE_CONFIG.cartLabel}</span>
            {totalItems > 0 && (
              <span className="num ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-[11px] font-bold text-primary">
                {totalItems}
              </span>
            )}
          </Button>
        </div>
      </div>

      {/* Category Navigation Strip */}
      <div className="border-t border-slate-100 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <nav className="flex items-center gap-1 overflow-x-auto py-1.5 no-scrollbar">
            {STORE_CATEGORY_NAV.map((c) => {
              const isActive = path === SITE_ROUTES.home && activeCategory === c.value;
              return (
                <button
                  key={c.label}
                  type="button"
                  onClick={() => handleCatClick(c.value)}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors",
                    isActive
                      ? "bg-accent text-primary ring-1 ring-emerald-200"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
                  )}
                >
                  <c.icon className="h-3.5 w-3.5" />
                  <span>{c.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="hidden lg:flex items-center gap-4 shrink-0 text-[13px]">
            <Link
              to={SITE_ROUTES.orders}
              className={cn(
                "font-medium transition-colors",
                path.startsWith(SITE_ROUTES.orders) ? "text-primary" : "text-slate-600 hover:text-primary",
              )}
            >
              {STORE_CONFIG.trackOrderLabel}
            </Link>
            <button type="button" onClick={onOpenHowPickup} className="font-medium text-slate-600 hover:text-primary">
              {STORE_CONFIG.howPickupLabel}
            </button>
            {user && (
              <button
                type="button"
                onClick={() => {
                  api.auth.logout().catch(() => {});
                  setSession(null, null);
                }}
                className="md:hidden font-medium text-critical"
              >
                Sign out
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
