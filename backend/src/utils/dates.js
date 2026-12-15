export const DAY = 86_400_000;

export function startOfToday(now = new Date()) {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function addDays(days, from = startOfToday()) {
  return new Date(from.getTime() + days * DAY);
}

export function isoDate(d) {
  return d.toISOString().slice(0, 10);
}

export function daysUntil(dateIso, now = startOfToday()) {
  return Math.round((new Date(dateIso).getTime() - now.getTime()) / DAY);
}
