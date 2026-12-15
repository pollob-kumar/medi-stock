import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/app/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { API_MODE, request } from "@/lib/api/client";
import { useUser } from "@/lib/auth";
import { pageHead } from "@/lib/page-head";
import type { Settings, Supplier } from "@/lib/types";

export const Route = createFileRoute("/settings")({
  head: () => pageHead("Settings", "Pharmacy profile, VAT, suppliers and staff accounts."),
  component: () => <AppShell><SettingsPage /></AppShell>,
});

function SettingsPage() {
  const qc = useQueryClient();
  const admin = useUser()?.role === "ADMIN";
  const s = useQuery({ queryKey: ["settings"], queryFn: api.settings.get });
  const sups = useQuery({ queryKey: ["suppliers"], queryFn: api.suppliers.list });
  const ddi = useQuery({ queryKey: ["interactions"], queryFn: api.clinical.interactions });
  const [v, setV] = useState<Settings | null>(null);
  useEffect(() => { if (s.data) setV(s.data); }, [s.data]);
  const save = useMutation({ mutationFn: () => api.settings.update(v!), onSuccess: () => { qc.invalidateQueries({ queryKey: ["settings"] }); toast.success("Settings saved"); } });
  const [sup, setSup] = useState<Partial<Supplier>>({});
  const addSup = useMutation({ mutationFn: () => api.suppliers.create(sup), onSuccess: () => { qc.invalidateQueries({ queryKey: ["suppliers"] }); setSup({}); toast.success("Supplier added"); }, onError: (e) => toast.error(e.message) });
  const [staff, setStaff] = useState({ name: "", email: "", password: "", role: "PHARMACIST" as const });
  const reg = useMutation({ mutationFn: () => api.auth.register(staff), onSuccess: (r) => toast.success(`Account created for ${r.user.name}`), onError: (e) => toast.error(e.message) });

  return (
    <>
      <PageHeader eyebrow="System" title="Settings" />
      <div className="grid gap-6 xl:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="mb-3 font-display text-lg font-bold text-slate-900">Pharmacy</h2>
          {v && <form className="grid grid-cols-2 gap-3" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
            {(["pharmacyName", "branch", "address", "phone", "dlNumber"] as const).map((k) => <div key={k} className={k === "address" ? "col-span-2 space-y-1" : "space-y-1"}><Label className="capitalize">{k.replace(/([A-Z])/g, " $1")}</Label><Input disabled={!admin} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} /></div>)}
            <div className="space-y-1"><Label>VAT %</Label><Input disabled={!admin} inputMode="decimal" value={v.vatRate} onChange={(e) => setV({ ...v, vatRate: Number(e.target.value) || 0 })} /></div>
            {admin && <div className="col-span-2"><Button type="submit">Save</Button></div>}
          </form>}
          <h2 className="mb-3 mt-8 font-display text-lg font-bold text-slate-900">Interaction rules</h2>
          <div className="divide-y divide-slate-100 border-y border-slate-100 text-sm">{ddi.data?.map((r) => <div key={r.id} className="flex gap-3 py-2"><span className="num w-20 text-xs font-medium text-slate-600">{r.severity}</span><span className="flex-1 text-slate-800">{r.drugA} × {r.drugB}</span></div>)}</div>
        </section>
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="mb-3 font-display text-lg font-bold text-slate-900">Suppliers</h2>
          <div className="divide-y divide-slate-100 border-y border-slate-100 text-sm">{sups.data?.map((x) => <div key={x.id} className="flex gap-3 py-2"><span className="flex-1 font-medium text-slate-900">{x.name}</span><span className="text-slate-500">{x.contactPerson} · {x.phone}</span><span className="num w-14 text-right">{x.leadTimeDays}d</span></div>)}</div>
          <form className="mt-3 grid grid-cols-4 gap-2" onSubmit={(e) => { e.preventDefault(); addSup.mutate(); }}>
            <Input className="col-span-2" placeholder="Supplier name" required value={sup.name ?? ""} onChange={(e) => setSup({ ...sup, name: e.target.value })} />
            <Input placeholder="Phone" value={sup.phone ?? ""} onChange={(e) => setSup({ ...sup, phone: e.target.value })} />
            <Input placeholder="Lead days" value={sup.leadTimeDays ?? ""} onChange={(e) => setSup({ ...sup, leadTimeDays: Number(e.target.value) || 0 })} />
            <Button type="submit" variant="outline" className="col-span-4">Add supplier</Button>
          </form>
          {admin && <>
            <h2 className="mb-3 mt-8 font-display text-lg font-bold text-slate-900">Staff account</h2>
            <form className="grid grid-cols-2 gap-2" onSubmit={(e) => { e.preventDefault(); reg.mutate(); }}>
              <Input placeholder="Full name" required value={staff.name} onChange={(e) => setStaff({ ...staff, name: e.target.value })} />
              <Input placeholder="Email" type="email" required value={staff.email} onChange={(e) => setStaff({ ...staff, email: e.target.value })} />
              <Input placeholder="Temporary password" type="password" required value={staff.password} onChange={(e) => setStaff({ ...staff, password: e.target.value })} />
              <Button type="submit" variant="outline">Create pharmacist</Button>
            </form>
          </>}
          <h2 className="mb-2 mt-8 font-display text-lg font-bold text-slate-900">Data connection</h2>
          <p className="text-sm text-slate-500">Currently using the {API_MODE === "mock" ? "built-in demo server — data stays in this browser" : "live backend"}.</p>
          {API_MODE === "mock" && <Button variant="outline" className="mt-3" onClick={async () => { await request("POST", "/dev/reset"); qc.invalidateQueries(); toast.success("Demo data restored"); }}>Reset demo data</Button>}
        </section>
      </div>
    </>
  );
}
