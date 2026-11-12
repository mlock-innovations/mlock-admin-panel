// ─── Booking calendar ─────────────────────────────────────────────────────────
// Turns one month of per-day booking counts into the grid the calendar draws.
// Pure functions with no React or network, so they can be tested directly.
// Dates are plain calendar dates (YYYY-MM-DD, India time as sent by the server), so no time zone
// maths is needed here: 14 October is the same date everywhere.

import type { UserCalendarDay } from '../types/activity.types';

/** Weeks start on Monday. */
export const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

/** 0 means no bookings; 4 is the busiest day of the month. */
export type ShadeLevel = 0 | 1 | 2 | 3 | 4;

export interface CalendarCell {
  /** YYYY-MM-DD */
  date: string;
  /** Day of the month, 1 to 31. */
  day: number;
  count: number;
  level: ShadeLevel;
}

/** Seven entries, Monday to Sunday. A null entry is a blank cell before the 1st or after the last day. */
export type CalendarWeek = readonly (CalendarCell | null)[];

/** How dark a day is, relative to the busiest day of the month. */
export function shadeLevel(count: number, max: number): ShadeLevel {
  if (count <= 0 || max <= 0) return 0;
  const ratio = count / max;
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}

/** The weeks of one month (month is 1 to 12), with each day's booking count and shade. */
export function buildMonthGrid(year: number, month: number, days: UserCalendarDay[]): CalendarWeek[] {
  const totalDays = new Date(Date.UTC(year, month, 0)).getUTCDate();
  // getUTCDay() is 0 for Sunday; shift so Monday is 0.
  const leadingBlanks = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const prefix = `${year}-${String(month).padStart(2, '0')}-`;

  const counts = new Map<number, number>();
  for (const entry of days) {
    if (!entry.date.startsWith(prefix)) continue;
    const day = Number(entry.date.slice(prefix.length));
    if (!Number.isInteger(day) || day < 1 || day > totalDays) continue;
    counts.set(day, (counts.get(day) ?? 0) + entry.booking_count);
  }
  const max = Math.max(0, ...counts.values());

  const cells: (CalendarCell | null)[] = Array.from({ length: leadingBlanks }, () => null);
  for (let day = 1; day <= totalDays; day += 1) {
    const count = counts.get(day) ?? 0;
    cells.push({ date: `${prefix}${String(day).padStart(2, '0')}`, day, count, level: shadeLevel(count, max) });
  }
  while (cells.length % 7 !== 0) cells.push(null);

  const weeks: CalendarWeek[] = [];
  for (let start = 0; start < cells.length; start += 7) weeks.push(cells.slice(start, start + 7));
  return weeks;
}

/** The text shown when hovering a day: "12 Oct · 2 bookings". */
export function cellLabel(cell: CalendarCell): string {
  const monthName = MONTH_SHORT[Number(cell.date.slice(5, 7)) - 1] ?? '';
  const bookings = cell.count === 0 ? 'No bookings' : cell.count === 1 ? '1 booking' : `${cell.count} bookings`;
  return `${cell.day} ${monthName} \u00b7 ${bookings}`;
}

/** All bookings in the grid. */
export function monthTotal(weeks: readonly CalendarWeek[]): number {
  let total = 0;
  for (const week of weeks) {
    for (const cell of week) total += cell?.count ?? 0;
  }
  return total;
}

const IST_OFFSET_MS = 330 * 60_000;

/** Today's date in India as YYYY-MM-DD. */
export function istDateString(now: Date): string {
  return new Date(now.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

const DAY_MS = 24 * 60 * 60_000;
const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

// Splits "2026-10-07" into numbers, or returns null when it is not a real calendar date.
function parseCalendarDate(date: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (match === null) return null;
  const [, yearText = '', monthText = '', dayText = ''] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  // Build the date and check it comes back unchanged, so 30 February or month 13 are rejected.
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (probe.getUTCFullYear() !== year || probe.getUTCMonth() !== month - 1 || probe.getUTCDate() !== day) return null;
  return { year, month, day };
}

/**
 * The start and end of one calendar day in India, as ISO times for the bookings filter. The end is one
 * millisecond before the next midnight because the server compares with "less than or equal".
 * Returns null when the text is not a real date.
 */
export function istDayWindow(date: string): { fromDate: string; toDate: string } | null {
  const parts = parseCalendarDate(date);
  if (parts === null) return null;
  const from = new Date(Date.UTC(parts.year, parts.month - 1, parts.day) - IST_OFFSET_MS);
  return { fromDate: from.toISOString(), toDate: new Date(from.getTime() + DAY_MS - 1).toISOString() };
}

/** "Wed 7 Oct 2026". Returns the text unchanged when it is not a real date. */
export function dayHeading(date: string): string {
  const parts = parseCalendarDate(date);
  if (parts === null) return date;
  const weekday = WEEKDAY_SHORT[new Date(Date.UTC(parts.year, parts.month - 1, parts.day)).getUTCDay()] ?? '';
  return `${weekday} ${parts.day} ${MONTH_SHORT[parts.month - 1] ?? ''} ${parts.year}`;
}

/** The text shown when hovering a day: "Wed 7 Oct 2026 · 7 bookings". */
export function cellTooltip(cell: CalendarCell): string {
  const bookings = cell.count === 0 ? 'No bookings' : cell.count === 1 ? '1 booking' : `${cell.count} bookings`;
  return `${dayHeading(cell.date)} \u00b7 ${bookings}`;
}
