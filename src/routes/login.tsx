import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { api } from "@/lib/api";
import { setSession } from "@/lib/auth";
import { AuthHeroPanel } from "@/components/shared/AuthHeroPanel";
import { AUTH_CONFIG, SITE_ROUTES } from "@/config/site.config";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/login")({
  validateSearch: (s: Record<string, unknown>): { redirect?: string } =>
    typeof s["redirect"] === "string" && s["redirect"] ? { redirect: s["redirect"] } : {},
  head: () => pageHead("Sign in", "Sign in to MediStock as a customer, pharmacist, or administrator."),
  component: Login,
});

function Login() {
  const navigate = useNavigate();
  const { redirect } = Route.useSearch();
  const [email, setEmail] = useState("customer@medistock.com");
  const [password, setPassword] = useState("Password123!");
  const cfg = AUTH_CONFIG.login;

  const login = useMutation({
    mutationFn: () => api.auth.login(email, password),
    onSuccess: (r) => {
      setSession(r.token, r.user);
      if (r.user.role === "ADMIN") navigate({ to: SITE_ROUTES.dashboard });
      else if (r.user.role === "PHARMACIST") navigate({ to: SITE_ROUTES.pos });
      else if (redirect === SITE_ROUTES.checkout) navigate({ to: SITE_ROUTES.checkout });
      else if (redirect === SITE_ROUTES.orders) navigate({ to: SITE_ROUTES.orders });
      else navigate({ to: SITE_ROUTES.home });
    },
  });

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[1.1fr_1fr]">
      <AuthHeroPanel
        titleLine1={cfg.heroTitleLine1}
        titleLine2={cfg.heroTitleLine2}
        subtitle={cfg.heroSubtitle}
        stats={cfg.stats}
      />

      <section className="flex items-center justify-center px-6 py-10">
        <form className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-7 shadow-xs" onSubmit={(e) => { e.preventDefault(); login.mutate(); }}>
          <Link to={SITE_ROUTES.home} className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to MediStock Store
          </Link>
          <div className="eyebrow">{cfg.eyebrow}</div>
          <h1 className="mt-2 font-display text-3xl font-semibold">{cfg.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{cfg.subtitle}</p>

          <div className="mt-7 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pw">Password</Label>
              <Input id="pw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            {login.error && <p className="text-sm text-critical">{login.error.message}</p>}
            <Button type="submit" className="w-full bg-primary hover:bg-primary-hover" disabled={login.isPending}>
              {login.isPending ? "Signing in…" : "Sign in"}
            </Button>
          </div>

          <p className="mt-5 text-center text-sm text-muted-foreground">
            New customer?{" "}
            <Link to={SITE_ROUTES.signup} search={redirect ? { redirect } : {}} className="font-medium text-primary hover:underline">
              Create an account
            </Link>
          </p>

          <div className="mt-7 border-t pt-4 text-xs text-muted-foreground">
            <div className="eyebrow mb-2">Demo accounts (click to fill)</div>
            {cfg.demoAccounts.map((acc) => (
              <button
                key={acc.email}
                type="button"
                className="num block py-0.5 hover:text-foreground"
                onClick={() => setEmail(acc.email)}
              >
                {acc.email} · {acc.role}
              </button>
            ))}
            <div className="num mt-1.5 text-muted-foreground/80">{cfg.demoPasswordHint}</div>
          </div>
        </form>
      </section>
    </div>
  );
}
