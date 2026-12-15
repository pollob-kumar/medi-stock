import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { api } from "@/lib/api";
import { setSession } from "@/lib/auth";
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
  const login = useMutation({
    mutationFn: () => api.auth.login(email, password),
    onSuccess: (r) => {
      setSession(r.token, r.user);
      if (r.user.role === "ADMIN") navigate({ to: "/dashboard" });
      else if (r.user.role === "PHARMACIST") navigate({ to: "/pos" });
      else if (redirect === "/checkout") navigate({ to: "/checkout" });
      else if (redirect === "/orders") navigate({ to: "/orders" });
      else navigate({ to: "/" });
    },
  });

  return (
    <div className="grid min-h-screen bg-[#F7FAF9] lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden flex-col justify-between bg-gradient-to-br from-emerald-950 via-emerald-800 to-[#059669] p-12 text-white lg:flex">
        <Link to="/" className="flex items-center gap-2.5 hover:opacity-90">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[#059669] shadow-sm">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
              <rect x="10" y="4" width="4" height="16" rx="1" />
              <rect x="4" y="10" width="16" height="4" rx="1" />
            </svg>
          </span>
          <span className="font-display text-2xl font-bold tracking-tight">MediStock</span>
        </Link>
        <div>
          <p className="font-display text-[42px] font-bold leading-[1.08] tracking-tight">
            Order online.<br />Skip the counter line.
          </p>
          <p className="mt-6 max-w-md text-sm leading-relaxed text-emerald-100/90">
            Customers order and pay directly while MediStock pharmacists pack FEFO-verified batches ready for express pickup — and staff manage inventory, billing, and expiry control in one system.
          </p>
        </div>
        <dl className="num grid grid-cols-3 gap-6 border-t border-white/20 pt-6 text-xs">
          <div><dt className="text-emerald-200">Pickup</dt><dd className="mt-1 font-semibold">Express Token</dd></div>
          <div><dt className="text-emerald-200">Rotation</dt><dd className="mt-1 font-semibold">FEFO Verified</dd></div>
          <div><dt className="text-emerald-200">Currency</dt><dd className="mt-1 font-semibold">BDT ৳</dd></div>
        </dl>
      </section>

      <section className="flex items-center justify-center px-6 py-10">
        <form className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-7 shadow-xs" onSubmit={(e) => { e.preventDefault(); login.mutate(); }}>
          <Link to="/" className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to MediStock Store
          </Link>
          <div className="eyebrow">Account sign-in</div>
          <h1 className="mt-2 font-display text-3xl font-semibold">Welcome back</h1>
          <p className="mt-1 text-sm text-muted-foreground">Sign in as Customer, Pharmacist, or Admin.</p>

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
            <Button type="submit" className="w-full bg-[#059669] hover:bg-[#047857]" disabled={login.isPending}>
              {login.isPending ? "Signing in…" : "Sign in"}
            </Button>
          </div>

          <p className="mt-5 text-center text-sm text-muted-foreground">
            New customer?{" "}
            <Link to="/signup" search={redirect ? { redirect } : {}} className="font-medium text-[#059669] hover:underline">
              Create an account
            </Link>
          </p>

          <div className="mt-7 border-t pt-4 text-xs text-muted-foreground">
            <div className="eyebrow mb-2">Demo accounts (click to fill)</div>
            <button type="button" className="num block py-0.5 hover:text-foreground" onClick={() => setEmail("customer@medistock.com")}>
              customer@medistock.com · CUSTOMER
            </button>
            <button type="button" className="num block py-0.5 hover:text-foreground" onClick={() => setEmail("pharmacist@medistock.com")}>
              pharmacist@medistock.com · PHARMACIST
            </button>
            <button type="button" className="num block py-0.5 hover:text-foreground" onClick={() => setEmail("admin@medistock.com")}>
              admin@medistock.com · ADMIN
            </button>
            <div className="num mt-1.5 text-muted-foreground/80">password: Password123!</div>
          </div>
        </form>
      </section>
    </div>
  );
}
