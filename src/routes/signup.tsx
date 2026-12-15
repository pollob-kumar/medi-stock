import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { setSession } from "@/lib/auth";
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
      if (redirect === "/checkout") navigate({ to: "/checkout" });
      else if (redirect === "/orders") navigate({ to: "/orders" });
      else navigate({ to: "/" });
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
            Your medicines packed<br />before you step in.
          </p>
          <p className="mt-6 max-w-md text-sm leading-relaxed text-emerald-100/90">
            Register once to save your phone number, pay online in seconds, and track live packing status with your Express Pickup Token.
          </p>
        </div>
        <dl className="num grid grid-cols-3 gap-6 border-t border-white/20 pt-6 text-xs">
          <div><dt className="text-emerald-200">Wait time</dt><dd className="mt-1 font-semibold">0 min queue</dd></div>
          <div><dt className="text-emerald-200">Payments</dt><dd className="mt-1 font-semibold">bKash · Nagad · Card</dd></div>
          <div><dt className="text-emerald-200">Tracking</dt><dd className="mt-1 font-semibold">Live status</dd></div>
        </dl>
      </section>

      <section className="flex items-center justify-center px-6 py-10">
        <form className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-7 shadow-xs" onSubmit={handleSubmit}>
          <Link to="/" className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to MediStock Store
          </Link>
          <div className="eyebrow">Customer registration</div>
          <h1 className="mt-2 font-display text-3xl font-semibold">Create account</h1>
          <p className="mt-1 text-sm text-muted-foreground">Order medicines online & track your pickup packets.</p>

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

            <Button type="submit" className="w-full bg-[#059669] hover:bg-[#047857]" disabled={signup.isPending}>
              {signup.isPending ? "Creating account…" : "Create customer account"}
            </Button>
          </div>

          <p className="mt-5 text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link to="/login" search={redirect ? { redirect } : {}} className="font-medium text-[#059669] hover:underline">
              Sign in
            </Link>
          </p>
        </form>
      </section>
    </div>
  );
}
