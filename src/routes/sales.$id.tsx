import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { fmtDate, fmtTk } from "@/lib/dates";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/sales/$id")({
  head: () => ({ meta: [{ title: "Invoice · MediStock" }, { name: "robots", content: "noindex" }] }),
  component: Invoice,
});

function Invoice() {
  const { id } = Route.useParams();
  const [fmt, setFmt] = useState<"80mm" | "A4">("80mm");
  const { data, error } = useQuery({ queryKey: ["invoice", id], queryFn: () => api.sales.invoice(id) });
  if (error) return <p className="text-critical">{error.message}</p>;
  if (!data) return null;
  const { sale: s, pharmacy: p } = data;
  return (
    <>
      <div className="no-print mb-6 flex flex-wrap items-center gap-2">
        <Link to="/sales" className="text-sm text-primary hover:underline">← Invoices</Link>
        <div className="flex-1" />
        {(["80mm", "A4"] as const).map((f) => <Button key={f} size="sm" variant={fmt === f ? "default" : "outline"} onClick={() => setFmt(f)}>{f}</Button>)}
        <Button size="sm" onClick={() => window.print()}>Print</Button>
        <Button size="sm" variant="outline" asChild><Link to="/pos">New sale</Link></Button>
      </div>
      <article className={cn("mx-auto bg-paper p-6 shadow-sm ring-1 ring-border", fmt === "80mm" ? "num max-w-[320px] text-[12px]" : "max-w-[794px] p-12 text-sm")}>
        <header className="border-b border-dashed border-foreground pb-3 text-center">
          <div className={cn("font-display font-semibold", fmt === "A4" ? "text-2xl" : "text-base")}>{p.pharmacyName}</div>
          <div>{p.address}</div><div>{p.phone} · {p.dlNumber}</div>
        </header>
        <div className="my-3 flex justify-between"><span>{s.invoiceNumber}</span><span>{new Date(s.createdAt).toLocaleString("en-GB")}</span></div>
        <div>Customer: {s.customerName ?? "Walk-in"} {s.customerPhone && `· ${s.customerPhone}`}</div>
        <div>Served by: {s.pharmacistName}</div>
        <table className="mt-3 w-full">
          <thead><tr className="border-y border-dashed border-foreground text-left"><th className="py-1 font-normal">Item</th><th className="text-right font-normal">Qty</th><th className="text-right font-normal">Rate</th><th className="text-right font-normal">Amount</th></tr></thead>
          <tbody>{s.items.map((it, i) => <tr key={i} className="align-top"><td className="py-1">{it.brandName}<div className="text-[10px] text-muted-foreground">B#{it.batchNumber} · exp {fmtDate(it.expiryDate)}</div></td><td className="text-right">{it.quantity}</td><td className="text-right">{it.unitPrice.toFixed(2)}</td><td className="text-right">{it.subtotal.toFixed(2)}</td></tr>)}</tbody>
        </table>
        <dl className="mt-2 space-y-0.5 border-t border-dashed border-foreground pt-2">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{fmtTk(s.totalAmount)}</dd></div>
          {s.vat > 0 && <div className="flex justify-between"><dt>VAT</dt><dd>{fmtTk(s.vat)}</dd></div>}
          {s.discount > 0 && <div className="flex justify-between"><dt>Discount</dt><dd>-{fmtTk(s.discount)}</dd></div>}
          <div className="flex justify-between text-base font-semibold"><dt>Net payable</dt><dd>{fmtTk(s.netPayable)}</dd></div>
          <div className="flex justify-between"><dt>Paid by</dt><dd>{s.paymentMethod}</dd></div>
        </dl>
        {s.ddiWarningAcknowledged && <p className="mt-2 text-[10px]">Interaction counselling given by pharmacist.</p>}
        <footer className="mt-4 border-t border-dashed border-foreground pt-2 text-center text-[10px]">Medicines once sold are not returnable without the original invoice.</footer>
      </article>
    </>
  );
}
