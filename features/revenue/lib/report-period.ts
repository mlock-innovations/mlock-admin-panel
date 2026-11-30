import type { BreakdownRow } from '../types/report.types';
import { addDays, dayCount } from './report-query';
import { bucketKeys, bucketLabel, fillSeries } from './report-shape';
import { toBar, type BarDatum } from './report-when';

// Helpers that tie the When section to the chosen dates: how many of each weekday the period holds,
// typical-day averages, the note under the heatmap title, and month-by-month bars.

const DAY_MS = 86_400_000;
const MAX_DAYS = 2000;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export type HeatMode = 'average' | 'total';

function utcDay(date: string): number {
  return Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)));
}

/** How many Sundays, Mondays and so on the period holds, Sunday first (the backend's numbering). */
export function weekdayOccurrences(from: string, to: string): number[] {
  const counts = [0, 0, 0, 0, 0, 0, 0];
  if (!DATE_PATTERN.test(from) || !DATE_PATTERN.test(to)) return counts;
  const end = utcDay(to);
  for (let at = utcDay(from), steps = 0; at <= end && steps < MAX_DAYS; at += DAY_MS, steps += 1) {
    const day = new Date(at).getUTCDay();
    counts[day] = (counts[day] ?? 0) + 1;
  }
  return counts;
}

/** A weekly pattern needs at least one full week of dates. */
export function hasWeeklyPattern(from: string, to: string): boolean {
  if (!DATE_PATTERN.test(from) || !DATE_PATTERN.test(to)) return false;
  return dayCount(from, to) >= 7;
}

/** Weekday-and-hour rows turned into what one typical day earned. Only revenue and bookings are averaged; the grid reads nothing else. */
export function averageRows(rows: readonly BreakdownRow[], occurrences: readonly number[]): BreakdownRow[] {
  return rows.map((r) => {
    const day = Number(r.key.split('-')[0]);
    if (!Number.isInteger(day) || day < 0 || day > 6) return r;
    const times = occurrences[day] ?? 0;
    if (times <= 0) return { ...r, net_paise: 0, bookings: 0 };
    return { ...r, net_paise: Math.round(r.net_paise / times), bookings: Number((r.bookings / times).toFixed(2)) };
  });
}

function formatDay(date: string): string {
  return `${Number(date.slice(8, 10))} ${MONTHS[Number(date.slice(5, 7)) - 1] ?? ''} ${date.slice(0, 4)}`;
}

/** The line under the heatmap title: which dates it covers and what one square means. */
export function heatNote(from: string, to: string, mode: HeatMode): string {
  const span = `${formatDay(from)} to ${formatDay(to)}`;
  return mode === 'average' ? `Each square is the average for one typical day, from ${span}.` : `Each square adds up every matching day from ${span}.`;
}

/** One bar for every calendar month the period touches, zeros for quiet months. The first and last month can be partial. */
export function monthBars(rows: readonly BreakdownRow[], from: string, to: string): BarDatum[] {
  if (!DATE_PATTERN.test(from) || !DATE_PATTERN.test(to)) return [];
  const keys = bucketKeys(`${from}T00:00:00+05:30`, `${addDays(to, 1)}T00:00:00+05:30`, 'month');
  return fillSeries(rows, keys).map((r) => toBar({ ...r, label: bucketLabel(r.key, 'month') }));
}
