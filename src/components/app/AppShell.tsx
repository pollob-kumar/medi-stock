import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { getToken } from "@/lib/api/client";
import { setSession, useUser } from "@/lib/auth";
import { SITE_ROUTES } from "@/config/site.config";
import { AdminSidebar } from "./AdminSidebar";
import { AdminMobileBar } from "./AdminMobileBar";

export { PageHeader } from "./PageHeader";

export function AppShell({ children }: { children: ReactNode }) {
  const user = useUser();
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setSession(null, null);
      navigate({ to: SITE_ROUTES.login });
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
          navigate({ to: SITE_ROUTES.login });
        } else if (dbUser.role === "CUSTOMER") {
          setSession(token, dbUser);
          navigate({ to: SITE_ROUTES.home });
        } else {
          setSession(token, dbUser);
          setReady(true);
        }
      })
      .catch(() => {
        if (cancelled) return;
        setSession(null, null);
        navigate({ to: SITE_ROUTES.login });
      });
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  const settings = useQuery({ queryKey: ["settings"], queryFn: api.settings.get, enabled: ready });
  const alerts = useQuery({
    queryKey: ["alerts", "open"],
    queryFn: () => api.alerts.list({ resolved: false }),
    enabled: ready,
  });
  const orders = useQuery({
    queryKey: ["staff-orders", "badge"],
    queryFn: () => api.orders.list(),
    enabled: ready,
    refetchInterval: 10000,
  });

  const critical =
    alerts.data?.filter((a) => a.alertType === "EXPIRY_30_DAYS" || a.alertType === "EXPIRED").length ?? 0;
  const pendingOrders =
    orders.data?.filter((o) => o.orderStatus === "PENDING" || o.orderStatus === "PACKING").length ?? 0;

  if (!ready) return <div className="min-h-screen bg-background" />;

  return (
    <div className="flex min-h-screen bg-background">
      <AdminSidebar
        open={open}
        onClose={() => setOpen(false)}
        user={user}
        settings={settings.data}
        criticalAlertsCount={critical}
        pendingOrdersCount={pendingOrders}
      />

      {open && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/30 backdrop-blur-[1px] lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <AdminMobileBar onOpenMenu={() => setOpen(true)} />
        <main className="flex-1 px-5 py-6 lg:px-9 lg:py-7">{children}</main>
      </div>
    </div>
  );
}
