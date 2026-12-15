import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AppShell, PageHeader } from "@/components/app/AppShell";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { fmtTk } from "@/lib/dates";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/sales")({
  head: () => pageHead("Invoices", "Sales history with batch-level traceability."),
  component: () => <AppShell><SalesLayout /></AppShell>,
});

function SalesLayout() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  return path === "/sales" || path === "/sales/" ? <Sales /> : <Outlet />;
}

function Sales() {
  const [q, setQ] = useState(""); const [pm, setPm] = useState("");
  const { data } = useQuery({ queryKey: ["sales", q, pm], queryFn: () => api.sales.list({ q, paymentMethod: pm }) });
  return (
    <>
      <PageHeader eyebrow="Counter" title="Invoices" />
      <div className="mb-4 flex gap-2"><Input className="w-72 bg-white" placeholder="Invoice no., customer or phone" value={q} onChange={(e) => setQ(e.target.value)} /><select className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800 outline-none focus:border-primary" value={pm} onChange={(e) => setPm(e.target.value)}><option value="">All payments</option>{["CASH", "BKASH", "NAGAD", "CARD"].map((p) => <option key={p}>{p}</option>)}</select></div>
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-slate-200 bg-slate-50/80 text-left">{["Invoice", "Date", "Customer", "Items", "Payment", "Net"].map((h) => <th key={h} className="eyebrow px-3 py-2.5">{h}</th>)}</tr></thead>
          <tbody>{data?.data.map((s) => <tr key={s.id} className="border-b border-slate-100 hover:bg-emerald-50/40"><td className="num px-3 py-2.5"><Link to="/sales/$id" params={{ id: s.id }} className="font-medium text-primary hover:underline">{s.invoiceNumber}</Link></td><td className="num px-3 text-slate-600">{new Date(s.createdAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</td><td className="px-3 text-slate-900">{s.customerName ?? "Walk-in"}</td><td className="num px-3">{s.items.length}</td><td className="num px-3 text-xs">{s.paymentMethod}</td><td className="num px-3 font-semibold text-slate-900">{fmtTk(s.netPayable)}</td></tr>)}</tbody>
        </table>
      </div>
    </>
  );
}
