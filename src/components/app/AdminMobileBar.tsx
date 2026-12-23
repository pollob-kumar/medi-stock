import { Link } from "@tanstack/react-router";
import { Menu } from "lucide-react";
import { BrandLogo } from "@/components/shared/BrandLogo";
import { SITE_ROUTES } from "@/config/site.config";

export function AdminMobileBar({ onOpenMenu }: { onOpenMenu: () => void }) {
  return (
    <div className="no-print flex items-center justify-between gap-3 border-b border-emerald-100 bg-white px-4 py-3 lg:hidden">
      <div className="flex items-center gap-3">
        <button
          aria-label="Open menu"
          onClick={onOpenMenu}
          className="rounded-md p-1 text-slate-700 hover:bg-slate-100"
        >
          <Menu className="h-5 w-5" />
        </button>
        <BrandLogo to={SITE_ROUTES.dashboard} subtitle="" size="sm" />
      </div>
      <Link
        to={SITE_ROUTES.home}
        className="rounded-md bg-accent px-2.5 py-1 text-xs font-semibold text-primary"
      >
        Storefront
      </Link>
    </div>
  );
}
