import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { LayoutGrid, ScanLine, Boxes, PackagePlus, CalendarClock, Grid3x3, LineChart, Receipt, Settings, LogOut, Menu, PackageCheck, ExternalLink } from "lucide-react";
import { useUser, setSession } from "@/lib/auth";
import { getToken, API_MODE } from "@/lib/api/client";
import { api } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";

const nav = [
  { to: "/dashboard", label: "Overview", icon: LayoutGrid, k: "01" },
  { to: "/orders-queue", label: "Online orders", icon: PackageCheck, k: "02" },
  { to: "/pos", label: "Billing counter", icon: ScanLine, k: "03" },
  { to: "/inventory", label: "Medicines", icon: Boxes, k: "04" },
  { to: "/batches", label: "Batches & stock-in", icon: PackagePlus, k: "05" },
  { to: "/alerts", label: "Expiry watch", icon: CalendarClock, k: "06" },
  { to: "/matrix", label: "ABC–XYZ matrix", icon: Grid3x3, k: "07" },
  { to: "/forecast", label: "Demand & reorder", icon: LineChart, k: "08" },
  { to: "/sales", label: "Invoices", icon: Receipt, k: "09" },
  { to: "/settings", label: "Settings", icon: Settings, k: "10" },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const user = useUser();
  const navigate = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setSession(null, null);
      navigate({ to: "/login" });
      return;
    }
    let cancelled = false;
    api.auth
      .me()
      .then((res) => {
        if (cancelled) return;
        const dbUser = res?.user;
        if (!dbUser) {
          setSession(null, null);
          navigate({ to: "/login" });
        } else if (dbUser.role === "CUSTOMER") {
          setSession(token, dbUser);
          navigate({ to: "/" });
        } else {
          setSession(token, dbUser);
          setReady(true);
        }
      })
      .catch(() => {
        if (cancelled) return;
        setSession(null, null);
        navigate({ to: "/login" });
      });
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  const settings = useQuery({ queryKey: ["settings"], queryFn: api.settings.get, enabled: ready });
  const alerts = useQuery({ queryKey: ["alerts", "open"], queryFn: () => api.alerts.list({ resolved: false }), enabled: ready });
  const orders = useQuery({ queryKey: ["staff-orders", "badge"], queryFn: () => api.orders.list(), enabled: ready, refetchInterval: 10000 });
  const critical = alerts.data?.filter((a) => a.alertType === "EXPIRY_30_DAYS" || a.alertType === "EXPIRED").length ?? 0;
  const pendingOrders = orders.data?.filter((o) => o.orderStatus === "PENDING" || o.orderStatus === "PACKING").length ?? 0;

  if (!ready) return <div className="min-h-screen bg-background" />;

  return (
    <div className="flex min-h-screen bg-background">
      <aside className={cn("no-print fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-emerald-100 bg-sidebar text-sidebar-foreground shadow-xs transition-transform lg:translate-x-0", open ? "translate-x-0" : "-translate-x-full")}>
        <div className="border-b border-slate-100 px-4 pb-4 pt-4">
          <div className="flex items-center justify-between gap-2">
            <Link to="/dashboard" className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#059669] text-white shadow-xs">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                  <rect x="10" y="4" width="4" height="16" rx="1" />
                  <rect x="4" y="10" width="16" height="4" rx="1" />
                </svg>
              </span>
              <div>
                <div className="font-display text-lg font-bold tracking-tight text-emerald-950 leading-none">MediStock</div>
                <div className="text-[10px] font-medium text-[#059669]">Staff & Admin</div>
              </div>
            </Link>
            <Link to="/" className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-[#059669] hover:bg-emerald-100">
              Store <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
          <div className="mt-3 rounded-lg border border-emerald-100 bg-[#EFF6F3] px-3 py-2">
            <div className="text-[13px] font-semibold leading-tight text-slate-900">{settings.data?.pharmacyName ?? "—"}</div>
            <div className="num mt-0.5 text-[11px] text-slate-600">{settings.data?.branch} · {settings.data?.dlNumber}</div>
          </div>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-2.5 py-3">
          {nav.map((n) => {
            const active = path.startsWith(n.to);
            return (
              <Link
                key={n.to}
                to={n.to}
                onClick={() => setOpen(false)}
                className={cn(
                  "group flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13.5px] font-medium transition-colors",
                  active
                    ? "bg-emerald-50 text-[#059669] ring-1 ring-emerald-200"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
                )}
              >
                <n.icon className={cn("h-4 w-4 shrink-0", active ? "text-[#059669]" : "text-slate-400 group-hover:text-slate-600")} strokeWidth={1.75} />
                <span className="flex-1">{n.label}</span>
                {n.to === "/alerts" && critical > 0 && (
                  <span className="num rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">{critical}</span>
                )}
                {n.to === "/orders-queue" && pendingOrders > 0 && (
                  <span className="num rounded-full bg-[#059669] px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">{pendingOrders}</span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 bg-slate-50/60 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#059669] text-xs font-semibold text-white">
              {user?.name.split(" ").slice(-2).map((w) => w[0]).join("")}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13px] font-semibold text-slate-900">{user?.name}</div>
              <div className="num text-[10px] font-medium text-[#059669]">{user?.role}</div>
            </div>
            <button
              aria-label="Sign out"
              className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
              onClick={() => { api.auth.logout().catch(() => {}); setSession(null, null); navigate({ to: "/login" }); }}
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
          <div className="num mt-2.5 text-[10px] text-slate-500">API · {API_MODE === "mock" ? "demo server (in-browser)" : "live backend"}</div>
        </div>
      </aside>

      {open && <div className="fixed inset-0 z-30 bg-slate-900/30 backdrop-blur-[1px] lg:hidden" onClick={() => setOpen(false)} />}

      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <div className="no-print flex items-center justify-between gap-3 border-b border-emerald-100 bg-white px-4 py-3 lg:hidden">
          <div className="flex items-center gap-3">
            <button aria-label="Open menu" onClick={() => setOpen(true)} className="rounded-md p-1 text-slate-700 hover:bg-slate-100">
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#059669] text-white">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                  <rect x="10" y="4" width="4" height="16" rx="1" />
                  <rect x="4" y="10" width="16" height="4" rx="1" />
                </svg>
              </span>
              <span className="font-display text-lg font-bold text-emerald-950">MediStock</span>
            </div>
          </div>
          <Link to="/" className="rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-[#059669]">Storefront</Link>
        </div>
        <main className="flex-1 px-5 py-6 lg:px-9 lg:py-7">{children}</main>
      </div>
    </div>
  );
}

export function PageHeader({ eyebrow, title, children, note }: { eyebrow: string; title: string; note?: string; children?: ReactNode }) {
  return (
    <header className="no-print mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1 className="mt-1 font-display text-2xl font-bold leading-tight tracking-tight text-slate-900 sm:text-[28px]">{title}</h1>
        {note && <p className="mt-1.5 max-w-2xl text-sm text-slate-600">{note}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </header>
  );
}
