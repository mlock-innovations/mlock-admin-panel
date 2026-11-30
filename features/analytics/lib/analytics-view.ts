import type { ActiveUserBucket, DailyBookingCount, StationRevenue } from '../types/analytics.types';

export type UsageInterval = 'day' | 'week' | 'month';
export type CalendarView = 'month' | 'year';

const LOCALE = 'en-GB';

function parseDate(iso: string): Date | null {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Short axis label for a usage bucket: "1 Oct", or "Oct 2026" for months. Dates are read as UTC, the way the backend buckets them. */
export function bucketLabel(iso: string, interval: UsageInterval): string {
  const date = parseDate(iso);
  if (!date) return iso;
  if (interval === 'month') return date.toLocaleDateString(LOCALE, { month: 'short', year: 'numeric', timeZone: 'UTC' });
  return date.toLocaleDateString(LOCALE, { day: 'numeric', month: 'short', timeZone: 'UTC' });
}

/** Longer title for a tooltip. */
export function bucketTitle(iso: string, interval: UsageInterval): string {
  const date = parseDate(iso);
  if (!date) return iso;
  if (interval === 'month') return date.toLocaleDateString(LOCALE, { month: 'long', year: 'numeric', timeZone: 'UTC' });
  if (interval === 'week') return `Week of ${date.toLocaleDateString(LOCALE, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })}`;
  return date.toLocaleDateString(LOCALE, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

export function summariseUsage(buckets: readonly ActiveUserBucket[]): { peak: ActiveUserBucket | null; average: number } {
  let peak: ActiveUserBucket | null = null;
  let total = 0;
  for (const bucket of buckets) {
    total += bucket.active_users;
    if (peak === null || bucket.active_users > peak.active_users) peak = bucket;
  }
  return { peak, average: buckets.length === 0 ? 0 : Math.round((total / buckets.length) * 10) / 10 };
}

/** An event name such as "booking_created" as readable text: "Booking created". */
export function eventLabel(name: string): string {
  const text = name.replace(/[._]/g, ' ').trim();
  if (text === '') return 'Unknown';
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function shareOf(count: number, total: number): number {
  return total <= 0 ? 0 : Math.round((count / total) * 100);
}

/** Names for a list of items. A name used more than once gets the first four characters of its id, so the rows can be told apart. */
export function uniqueLabels(items: readonly { id: string; name: string }[]): string[] {
  const seen = new Map<string, number>();
  for (const item of items) seen.set(item.name, (seen.get(item.name) ?? 0) + 1);
  return items.map((item) => ((seen.get(item.name) ?? 0) > 1 ? `${item.name} (${item.id.slice(0, 4)})` : item.name));
}

export function sumBookings(days: readonly DailyBookingCount[]): number {
  return days.reduce((sum, day) => sum + day.booking_count, 0);
}

export function sumRevenuePaise(stations: readonly StationRevenue[]): number {
  return stations.reduce((sum, station) => sum + station.total_revenue_paise, 0);
}

export function periodLabel(view: CalendarView, year: number, monthIndex: number): string {
  if (view === 'year') return String(year);
  return new Date(Date.UTC(year, monthIndex, 1)).toLocaleDateString(LOCALE, { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

/** False once the calendar is showing the current month (or year), so the admin cannot page into the future. */
export function canGoNext(view: CalendarView, year: number, monthIndex: number, currentYear: number, currentMonthIndex: number): boolean {
  if (view === 'year') return year < currentYear;
  return year < currentYear || (year === currentYear && monthIndex < currentMonthIndex);
}

/** Which of five shades a day gets, scaled to the busiest day shown. */
export function heatLevel(count: number, max: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0 || max <= 0) return 0;
  const fraction = count / max;
  if (fraction >= 0.75) return 4;
  if (fraction >= 0.5) return 3;
  if (fraction >= 0.25) return 2;
  return 1;
}

export interface MonthCell {
  day: number;
  date: string;
  count: number;
}

/** The cells of a month calendar, Monday first: null for the blanks before day 1 and after the last day. */
export function monthCells(year: number, month: number, days: readonly DailyBookingCount[]): (MonthCell | null)[] {
  const counts = new Map(days.map((day) => [day.date.slice(0, 10), day.booking_count] as const));
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const leading = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const total = Math.ceil((leading + daysInMonth) / 7) * 7;
  return Array.from({ length: total }, (_, index) => {
    const day = index - leading + 1;
    if (day < 1 || day > daysInMonth) return null;
    const date = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return { day, date, count: counts.get(date) ?? 0 };
  });
}
