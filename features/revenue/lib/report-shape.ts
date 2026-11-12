import type { BreakdownRow, SummaryResponse, TimeUnit } from '../types/report.types';

// Turns what the backend sends into what the charts draw: every bucket present (zeros for quiet ones), the previous
// period lined up underneath, 24 hours, 7 weekdays, a heatmap grid, readable labels.
// Times are India local time written as 'YYYY-MM-DDTHH:MM:SS', the same keys the backend uses.

const INDIA_OFFSET_MS = 19_800_000;
const MAX_KEYS = 5000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Weekdays Monday first, as numbers where 0 is Sunday (the backend's numbering). */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;

// ─── Labels ────────────────────────────────────────────────────────────────

export function hourLabel(hour: number): string {
  const twelve = hour % 12 === 0 ? 12 : hour % 12;
  return `${twelve} ${hour < 12 ? 'am' : 'pm'}`;
}

interface KeyParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

function parts(key: string): KeyParts {
  return { year: Number(key.slice(0, 4)), month: Number(key.slice(5, 7)), day: Number(key.slice(8, 10)), hour: Number(key.slice(11, 13)), minute: Number(key.slice(14, 16)) };
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function monthName(month: number): string {
  return MONTHS[month - 1] ?? '';
}

function weekdayName(p: KeyParts): string {
  return WEEKDAYS_SHORT[new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay()] ?? '';
}

/** A short label for the chart's bottom axis. */
export function bucketTick(key: string, unit: TimeUnit): string {
  const p = parts(key);
  switch (unit) {
    case 'minute':
      return `${pad(p.hour)}:${pad(p.minute)}`;
    case 'hour':
      return p.hour === 0 ? `${p.day} ${monthName(p.month)}` : hourLabel(p.hour);
    case 'day':
    case 'week':
      return `${p.day} ${monthName(p.month)}`;
    case 'month':
      return `${monthName(p.month)} ${pad(p.year % 100)}`;
  }
}

/** A full label for tooltips and tables. */
export function bucketLabel(key: string, unit: TimeUnit): string {
  const p = parts(key);
  switch (unit) {
    case 'minute':
      return `${p.day} ${monthName(p.month)}, ${pad(p.hour)}:${pad(p.minute)}`;
    case 'hour':
      return `${p.day} ${monthName(p.month)}, ${hourLabel(p.hour)}`;
    case 'day':
      return `${weekdayName(p)}, ${p.day} ${monthName(p.month)} ${p.year}`;
    case 'week':
      return `Week of ${p.day} ${monthName(p.month)} ${p.year}`;
    case 'month':
      return `${monthName(p.month)} ${p.year}`;
  }
}

const DURATION_LABELS: Record<string, string> = {
  '0-30': 'Up to 30 min',
  '31-60': '31–60 min',
  '61-120': '1–2 hours',
  '121-240': '2–4 hours',
  '241-480': '4–8 hours',
  '480+': 'Over 8 hours',
};

export function durationLabel(key: string): string {
  return DURATION_LABELS[key] ?? key;
}

export function sizeLabel(size: string): string {
  return size.charAt(0).toUpperCase() + size.slice(1);
}

// ─── Rows ──────────────────────────────────────────────────────────────────

export function zeroRow(key: string, label: string = key): BreakdownRow {
  return {
    key, label, bookings: 0, completed: 0, cancelled: 0, expired: 0, paid_bookings: 0, gross_paise: 0, discount_paise: 0,
    billed_paise: 0, refunded_paise: 0, net_paise: 0, wallet_paise: 0, discounted_bookings: 0, lost_paise: 0, booked_minutes: 0,
  };
}

const ADDED: readonly (keyof BreakdownRow)[] = [
  'bookings', 'completed', 'cancelled', 'expired', 'paid_bookings', 'gross_paise', 'discount_paise', 'billed_paise',
  'refunded_paise', 'net_paise', 'wallet_paise', 'discounted_bookings', 'lost_paise', 'booked_minutes',
];

export function sumRows(rows: readonly BreakdownRow[], key: string, label: string): BreakdownRow {
  const total: BreakdownRow = zeroRow(key, label);
  const sums: Record<string, number> = {};
  for (const field of ADDED) sums[field] = rows.reduce((sum, r) => sum + (r[field] as number), 0);
  return { ...total, ...sums };
}

export function shareOf(part: number, whole: number): number {
  return whole > 0 ? part / whole : 0;
}

/** The biggest `count` rows by revenue, with everything else folded into one grey "Other" row. */
export function topWithOther(rows: readonly BreakdownRow[], count: number): BreakdownRow[] {
  const sorted = [...rows].sort((a, b) => b.net_paise - a.net_paise || a.label.localeCompare(b.label));
  if (sorted.length <= count) return sorted;
  return [...sorted.slice(0, count), sumRows(sorted.slice(count), 'other', 'Other')];
}

// ─── Time buckets ──────────────────────────────────────────────────────────

// Times are handled as "India local time stored as if it were UTC", so UTC maths gives India clock times.
function truncateLocal(ms: number, unit: TimeUnit): number {
  const d = new Date(ms);
  const y = d.getUTCFullYear();
  const mo = d.getUTCMonth();
  const day = d.getUTCDate();
  switch (unit) {
    case 'minute':
      return Date.UTC(y, mo, day, d.getUTCHours(), d.getUTCMinutes());
    case 'hour':
      return Date.UTC(y, mo, day, d.getUTCHours());
    case 'day':
      return Date.UTC(y, mo, day);
    case 'week':
      return Date.UTC(y, mo, day - ((d.getUTCDay() + 6) % 7));
    case 'month':
      return Date.UTC(y, mo, 1);
  }
}

function stepLocal(ms: number, unit: TimeUnit): number {
  switch (unit) {
    case 'minute':
      return ms + 60_000;
    case 'hour':
      return ms + 3_600_000;
    case 'day':
      return ms + 86_400_000;
    case 'week':
      return ms + 7 * 86_400_000;
    case 'month': {
      const d = new Date(ms);
      return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1);
    }
  }
}

/** Every bucket key from `from` up to (not including) `to`, in India time. Weeks start on Monday, like the database. */
export function bucketKeys(fromIso: string, toIso: string, unit: TimeUnit): string[] {
  const end = new Date(toIso).getTime() + INDIA_OFFSET_MS;
  const keys: string[] = [];
  for (let at = truncateLocal(new Date(fromIso).getTime() + INDIA_OFFSET_MS, unit); at < end && keys.length < MAX_KEYS; at = stepLocal(at, unit)) {
    keys.push(new Date(at).toISOString().slice(0, 19));
  }
  return keys;
}

/** The real rows in key order, with a zero row for every key that had no bookings. */
export function fillSeries(rows: readonly BreakdownRow[], keys: readonly string[]): BreakdownRow[] {
  const byKey = new Map(rows.map((r) => [r.key, r]));
  return keys.map((key) => byKey.get(key) ?? zeroRow(key));
}

export interface TrendPoint {
  key: string;
  tick: string;
  label: string;
  net: number;
  bookings: number;
  cumulative: number;
  previousKey: string | null;
  previousLabel: string | null;
  previousNet: number | null;
  previousBookings: number | null;
  previousCumulative: number | null;
}

/** This period and the one before it, bucket by bucket, ready to draw. */
export function buildTrend(summary: SummaryResponse): TrendPoint[] {
  const { interval } = summary;
  const keys = bucketKeys(summary.from, summary.to, interval);
  const previousKeys = bucketKeys(summary.previous_from, summary.previous_to, interval);
  const current = fillSeries(summary.series, keys);
  const previous = fillSeries(summary.previous_series, previousKeys);
  let running = 0;
  let previousRunning = 0;
  return current.map((r, i) => {
    running += r.net_paise;
    const before = previous[i];
    if (before) previousRunning += before.net_paise;
    return {
      key: r.key,
      tick: bucketTick(r.key, interval),
      label: bucketLabel(r.key, interval),
      net: r.net_paise,
      bookings: r.bookings,
      cumulative: running,
      previousKey: before ? before.key : null,
      previousLabel: before ? bucketLabel(before.key, interval) : null,
      previousNet: before ? before.net_paise : null,
      previousBookings: before ? before.bookings : null,
      previousCumulative: before ? previousRunning : null,
    };
  });
}

// ─── Time of day, weekday, heatmap ─────────────────────────────────────────

/** Always 24 rows, midnight first, with zeros for hours that had no bookings. */
export function fillHours(rows: readonly BreakdownRow[]): BreakdownRow[] {
  const byKey = new Map(rows.map((r) => [r.key, r]));
  return Array.from({ length: 24 }, (_, hour) => ({ ...(byKey.get(String(hour)) ?? zeroRow(String(hour))), label: hourLabel(hour) }));
}

/** Always 7 rows, Monday first. */
export function fillWeekdays(rows: readonly BreakdownRow[]): BreakdownRow[] {
  const byKey = new Map(rows.map((r) => [r.key, r]));
  return WEEK_ORDER.map((day) => ({ ...(byKey.get(String(day)) ?? zeroRow(String(day))), label: WEEKDAYS_SHORT[day] ?? '' }));
}

export type HeatMeasure = 'net_paise' | 'bookings';

export interface HeatmapDay {
  day: number;
  label: string;
  values: number[];
  total: number;
}

export interface Heatmap {
  days: HeatmapDay[];
  max: number;
  total: number;
}

/** A 7 by 24 grid, Monday first, from the weekday-and-hour rows. */
export function buildHeatmap(rows: readonly BreakdownRow[], measure: HeatMeasure): Heatmap {
  const byKey = new Map(rows.map((r) => [r.key, r]));
  const days = WEEK_ORDER.map((day): HeatmapDay => {
    const values = Array.from({ length: 24 }, (_, hour) => byKey.get(`${day}-${hour}`)?.[measure] ?? 0);
    return { day, label: WEEKDAYS_SHORT[day] ?? '', values, total: values.reduce((sum, v) => sum + v, 0) };
  });
  return { days, max: Math.max(0, ...days.flatMap((d) => d.values)), total: days.reduce((sum, d) => sum + d.total, 0) };
}

export interface PeakHour {
  hour: number;
  label: string;
  value: number;
}

/** The busiest hours, biggest first. Hours with nothing in them are left out. */
export function peakHours(rows: readonly BreakdownRow[], measure: HeatMeasure, count: number): PeakHour[] {
  return fillHours(rows)
    .map((r, hour) => ({ hour, label: r.label, value: r[measure] }))
    .filter((h) => h.value > 0)
    .sort((a, b) => b.value - a.value || a.hour - b.hour)
    .slice(0, count);
}

// ─── Small trend lines for the figure tiles ────────────────────────────────

/** One row for every bucket of the window, zeros where nothing was booked. */
export function currentSeriesRows(summary: SummaryResponse): BreakdownRow[] {
  return fillSeries(summary.series, bucketKeys(summary.from, summary.to, summary.interval));
}

export interface KpiSeries {
  paidBookings: number[];
  avgBookingValue: number[];
  revenuePerHour: number[];
  refundRate: number[];
  discounts: number[];
  lost: number[];
}

/**
 * A line for each figure tile. Totals have a value in every bucket. Averages and rates skip buckets where
 * they are not defined (no paid bookings, no billed money), so a quiet day does not read as a drop to zero.
 */
export function kpiSeries(rows: readonly BreakdownRow[]): KpiSeries {
  const paid = rows.filter((r) => r.paid_bookings > 0);
  return {
    paidBookings: rows.map((r) => r.paid_bookings),
    avgBookingValue: paid.map((r) => Math.round(r.net_paise / r.paid_bookings)),
    revenuePerHour: rows.filter((r) => r.booked_minutes > 0).map((r) => Math.round(r.net_paise / (r.booked_minutes / 60))),
    refundRate: rows.filter((r) => r.billed_paise > 0).map((r) => r.refunded_paise / r.billed_paise),
    discounts: rows.map((r) => r.discount_paise),
    lost: rows.map((r) => r.lost_paise),
  };
}
