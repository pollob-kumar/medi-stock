export const DAY = 86_400_000;
export function startOfToday(now = new Date()) { const d = new Date(now); d.setHours(0, 0, 0, 0); return d; }
export function addDays(days: number, from = startOfToday()) { return new Date(from.getTime() + days * DAY); }
export function isoDate(d: Date) { return d.toISOString().slice(0, 10); }
export function daysUntil(dateIso: string, now = startOfToday()) { return Math.round((new Date(dateIso).getTime() - now.getTime()) / DAY); }
export function fmtDate(iso: string) { return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }); }
export function fmtTk(n: number) { return "৳" + n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
export function fmtTkShort(n: number) { return "৳" + Math.round(n).toLocaleString("en-IN"); }
