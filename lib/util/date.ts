/** Calendar-day math in UTC (no DST, no TZ drift). Dates are "YYYY-MM-DD". */

export function parseUTCDate(iso: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) throw new Error(`bad ISO date: ${iso}`);
  const ms = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (Number.isNaN(ms)) throw new Error(`invalid date: ${iso}`);
  return ms;
}

/** Whole calendar days from `fromISO` to `toISO` (negative if `to` precedes `from`). */
export function daysBetween(fromISO: string, toISO: string): number {
  return Math.round((parseUTCDate(toISO) - parseUTCDate(fromISO)) / 86_400_000);
}

export function addDaysISO(iso: string, days: number): string {
  return new Date(parseUTCDate(iso) + days * 86_400_000)
    .toISOString()
    .slice(0, 10);
}
