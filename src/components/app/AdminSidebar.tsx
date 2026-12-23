import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { ExternalLink, LogOut } from "lucide-react";
import { api } from "@/lib/api";
import { API_MODE } from "@/lib/api/client";
import { setSession } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/shared/BrandLogo";
import { ADMIN_NAV_ITEMS } from "@/config/navigation.config";
import { SITE_BRAND, SITE_ROUTES } from "@/config/site.config";
import type { Settings, User } from "@/lib/types";

export function AdminSidebar({
  open,
  onClose,
  user,
  settings,
  criticalAlertsCount,
  pendingOrdersCount,
}: {
  open: boolean;
  onClose: () => void;
  user: User | null;
  settings?: Settings | undefined;
  criticalAlertsCount: number;
  pendingOrdersCount: number;
}) {
  const navigate = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname });

  return (
    <aside
      className={cn(
        "no-print fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-emerald-100 bg-sidebar text-sidebar-foreground shadow-xs transition-transform lg:translate-x-0",
        open ? "translate-x-0" : "-translate-x-full",
      )}
    >
      <div className="border-b border-slate-100 px-4 pb-4 pt-4">
        <div className="flex items-center justify-between gap-2">
          <BrandLogo to={SITE_ROUTES.dashboard} subtitle={SITE_BRAND.adminSubtitle} size="sm" />
          <Link
            to={SITE_ROUTES.home}
            className="inline-flex items-center gap-1 rounded-md bg-accent px-2 py-1 text-[11px] font-semibold text-primary hover:bg-emerald-100"
          >
            Store <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
        <div className="mt-3 rounded-lg border border-emerald-100 bg-surface-mint px-3 py-2">
          <div className="text-[13px] font-semibold leading-tight text-slate-900">
            {settings?.pharmacyName ?? "—"}
          </div>
          <div className="num mt-0.5 text-[11px] text-slate-600">
            {settings?.branch} · {settings?.dlNumber}
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-2.5 py-3">
        {ADMIN_NAV_ITEMS.map((n) => {
          const active = path.startsWith(n.to);
          return (
            <Link
              key={n.to}
              to={n.to}
              onClick={onClose}
              className={cn(
                "group flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13.5px] font-medium transition-colors",
                active
                  ? "bg-accent text-primary ring-1 ring-emerald-200"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
              )}
            >
              <n.icon
                className={cn("h-4 w-4 shrink-0", active ? "text-primary" : "text-slate-400 group-hover:text-slate-600")}
                strokeWidth={1.75}
              />
              <span className="flex-1">{n.label}</span>
              {n.to === SITE_ROUTES.alerts && criticalAlertsCount > 0 && (
                <span className="num rounded-full bg-critical px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">
                  {criticalAlertsCount}
                </span>
              )}
              {n.to === SITE_ROUTES.ordersQueue && pendingOrdersCount > 0 && (
                <span className="num rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-semibold leading-none text-primary-foreground">
                  {pendingOrdersCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-slate-100 bg-slate-50/60 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-xs font-semibold text-primary-foreground">
            {user?.name.split(" ").slice(-2).map((w) => w[0]).join("")}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-semibold text-slate-900">{user?.name}</div>
            <div className="num text-[10px] font-medium text-primary">{user?.role}</div>
          </div>
          <button
            aria-label="Sign out"
            className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-critical"
            onClick={() => {
              api.auth.logout().catch(() => {});
              setSession(null, null);
              navigate({ to: SITE_ROUTES.login });
            }}
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
        <div className="num mt-2.5 text-[10px] text-slate-500">
          API · {API_MODE === "mock" ? "demo server (in-browser)" : "live backend"}
        </div>
      </div>
    </aside>
  );
}
