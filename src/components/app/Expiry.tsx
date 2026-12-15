import { expiryTier } from "@/lib/fefo";
import { daysUntil } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { ExpiryTier } from "@/lib/types";

export const tierStyle: Record<ExpiryTier, string> = {
  EXPIRED: "bg-critical text-primary-foreground border-critical",
  D30: "bg-critical-soft text-critical border-critical/30",
  D60: "bg-warning-soft text-warning border-warning/30",
  D90: "bg-notice-soft text-foreground border-notice/40",
  HEALTHY: "bg-healthy-soft text-healthy border-healthy/30",
};
export const tierLabel: Record<ExpiryTier, string> = { EXPIRED: "Expired", D30: "≤ 30 days", D60: "31–60 days", D90: "61–90 days", HEALTHY: "> 90 days" };

export function ExpiryBadge({ date, className }: { date: string; className?: string | undefined }) {
  const d = daysUntil(date);
  const t = expiryTier(d);
  return <span className={cn("num inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium leading-none whitespace-nowrap", tierStyle[t], className)}>{d < 0 ? `expired ${-d}d` : `${d}d left`}</span>;
}

export function Stat({ label, value, sub, tone }: { label: string; value: string; sub?: string | undefined; tone?: "critical" | "warning" | undefined }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
      <div className="eyebrow">{label}</div>
      <div className={cn("num mt-2 text-2xl font-bold leading-none text-slate-900", tone === "critical" && "text-critical", tone === "warning" && "text-warning")}>{value}</div>
      {sub && <div className="mt-1.5 text-xs text-slate-500">{sub}</div>}
    </div>
  );
}
