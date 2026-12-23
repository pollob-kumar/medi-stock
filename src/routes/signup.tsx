import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { setSession } from "@/lib/auth";
import { AuthHeroPanel } from "@/components/shared/AuthHeroPanel";
import { AUTH_CONFIG, SITE_ROUTES } from "@/config/site.config";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/signup")({
  validateSearch: (s: Record<string, unknown>): { redirect?: string } =>
    typeof s["redirect"] === "string" && s["redirect"] ? { redirect: s["redirect"] } : {},
  head: () => pageHead("Sign up", "Create a MediStock customer account for express medicine ordering and pickup tracking."),
  component: Signup,
});

function Signup() {
  const navigate = useNavigate();
  const { redirect } = Route.useSearch();
  const [form, setForm] = useState({ name: "", phone: "", email: "", password: "", confirm: "" });
  const [err, setErr] = useState<string | null>(null);
  const cfg = AUTH_CONFIG.signup;

  const signup = useMutation({
    mutationFn: () =>
      api.auth.signup({
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        password: form.password,
      }),
    onSuccess: (r) => {
      setSession(r.token, r.user);
      toast.success(`Welcome to MediStock, ${r.user.name}`);
      if (redirect === SITE_ROUTES.checkout) navigate({ to: SITE_ROUTES.checkout });
      else if (redirect === SITE_ROUTES.orders) navigate({ to: SITE_ROUTES.orders });
      else navigate({ to: SITE_ROUTES.home });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (form.password.length < 6) {
      setErr("Password must be at least 6 characters.");
      return;
    }
    if (form.password !== form.confirm) {
      setErr("Passwords do not match.");
      return;
    }
    signup.mutate();
  };

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[1.1fr_1fr]">
      <AuthHeroPanel
        titleLine1={cfg.heroTitleLine1}
        titleLine2={cfg.heroTitleLine2}
        subtitle={cfg.heroSubtitle}
        stats={cfg.stats}
      />

      <section className="flex items-center justify-center px-6 py-10">
        <form className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-7 shadow-xs" onSubmit={handleSubmit}>
          <Link to={SITE_ROUTES.home} className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to MediStock Store
          </Link>
          <div className="eyebrow">{cfg.eyebrow}</div>
          <h1 className="mt-2 font-display text-3xl font-semibold">{cfg.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{cfg.subtitle}</p>

          <div className="mt-7 space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="name">Full Name</Label>
              <Input
                id="name"
                placeholder="e.g. Sadia Rahman"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="phone">Phone Number</Label>
              <Input
                id="phone"
                placeholder="01XXXXXXXXX"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pw">Password</Label>
              <Input
                id="pw"
                type="password"
                placeholder="Min 6 characters"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cpw">Confirm Password</Label>
              <Input
                id="cpw"
                type="password"
                value={form.confirm}
                onChange={(e) => setForm({ ...form, confirm: e.target.value })}
                required
              />
            </div>

            {(err || signup.error) && (
              <p className="text-sm text-critical">{err ?? signup.error?.message}</p>
            )}

            <Button type="submit" className="w-full bg-primary hover:bg-primary-hover" disabled={signup.isPending}>
              {signup.isPending ? "Creating account…" : "Create customer account"}
            </Button>
          </div>

          <p className="mt-5 text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link to={SITE_ROUTES.login} search={redirect ? { redirect } : {}} className="font-medium text-primary hover:underline">
              Sign in
            </Link>
          </p>
        </form>
      </section>
    </div>
  );
}
