import { formatRupeesShort } from '@/utils/formatters';
import type { BreakdownRow } from '../types/report.types';
import { WEEK_ORDER, fillHours, fillWeekdays, hourLabel, peakHours, type HeatMeasure } from './report-shape';

// The numbers behind the When section: busiest hours, the weekday-by-hour grid, booking lengths.
// Hours are India hours of the day (0 to 23). Weekdays follow the backend: 0 is Sunday.

const NONE = '\u2014';
const EMPTY_CAPTION = 'No bookings in this period';
const FULL_WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

// ─── The booked-between filter ─────────────────────────────────────────────

export interface HourWindow {
  /** First hour shown, included. */
  from: number;
  /** Last hour shown, not included. */
  to: number;
}

/** The hours the filter row asks for, or the whole day when it is blank or not usable. */
export function hourWindow(hourFrom: string, hourTo: string): HourWindow {
  const whole = { from: 0, to: 24 };
  if (hourFrom.trim() === '' || hourTo.trim() === '') return whole;
  const from = Number(hourFrom);
  const to = Number(hourTo);
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to > 24 || from >= to) return whole;
  return { from, to };
}

// ─── Bars ──────────────────────────────────────────────────────────────────

export type BarMeasure = 'revenue' | 'bookings' | 'length';

export interface BarDatum {
  key: string;
  label: string;
  revenuePaise: number;
  bookings: number;
  paidBookings: number;
  /** Average booked minutes per paid booking. */
  avgMinutes: number;
  avgValuePaise: number;
}

export function toBar(row: BreakdownRow): BarDatum {
  return {
    key: row.key,
    label: row.label,
    revenuePaise: row.net_paise,
    bookings: row.bookings,
    paidBookings: row.paid_bookings,
    avgMinutes: row.paid_bookings > 0 ? Math.round(row.booked_minutes / row.paid_bookings) : 0,
    avgValuePaise: row.paid_bookings > 0 ? Math.round(row.net_paise / row.paid_bookings) : 0,
  };
}

/** One bar per hour in the window, zeros for quiet hours. */
export function hourBars(rows: readonly BreakdownRow[], span: HourWindow): BarDatum[] {
  return fillHours(rows).slice(span.from, span.to).map(toBar);
}

/** Seven bars, Monday first. */
export function weekdayBars(rows: readonly BreakdownRow[]): BarDatum[] {
  return fillWeekdays(rows).map(toBar);
}

export function barValue(bar: BarDatum, measure: BarMeasure): number {
  switch (measure) {
    case 'revenue':
      return bar.revenuePaise;
    case 'bookings':
      return bar.bookings;
    case 'length':
      return bar.avgMinutes;
  }
}

// ─── Time wording ──────────────────────────────────────────────────────────

/** "45 min", "1 h", "1 h 30 min". */
export function minutesLong(minutes: number): string {
  if (!Number.isFinite(minutes)) return NONE;
  const total = Math.max(0, Math.round(minutes));
  if (total < 60) return `${total} min`;
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

/** "45m", "1.5h", for chart axes. */
export function minutesShort(minutes: number): string {
  if (!Number.isFinite(minutes)) return NONE;
  const total = Math.max(0, Math.round(minutes));
  return total < 60 ? `${total}m` : `${Number((total / 60).toFixed(1))}h`;
}

// ─── Busiest times ─────────────────────────────────────────────────────────

export interface BestWindow {
  from: number;
  /** Not included, so 17 to 20 means 5 pm up to 8 pm. */
  to: number;
  value: number;
  /** This window's share of the whole day total, 0 to 1. */
  share: number;
}

/** The busiest run of `width` hours in a row. The earliest one wins a tie. Null when nothing happened. */
export function bestWindow(rows: readonly BreakdownRow[], measure: HeatMeasure, width: number): BestWindow | null {
  if (!Number.isInteger(width) || width < 1 || width > 24) return null;
  const hours = fillHours(rows).map((r) => r[measure]);
  const total = hours.reduce((sum, value) => sum + value, 0);
  if (total <= 0) return null;
  let best = { from: 0, value: -1 };
  for (let from = 0; from + width <= 24; from += 1) {
    const value = hours.slice(from, from + width).reduce((sum, v) => sum + v, 0);
    if (value > best.value) best = { from, value };
  }
  return { from: best.from, to: best.from + width, value: best.value, share: best.value / total };
}

export interface HighlightItem {
  key: 'peak-revenue' | 'peak-bookings' | 'peak-window' | 'peak-weekday' | 'booking-length';
  label: string;
  value: string;
  caption: string;
}

function item(key: HighlightItem['key'], label: string, value: string, caption: string): HighlightItem {
  return { key, label, value, caption };
}

function empty(key: HighlightItem['key'], label: string): HighlightItem {
  return item(key, label, NONE, EMPTY_CAPTION);
}

function countWords(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

/** The five headline answers at the top of the When section. */
export function buildHighlights(hours: readonly BreakdownRow[], weekdays: readonly BreakdownRow[]): HighlightItem[] {
  const byRevenue = peakHours(hours, 'net_paise', 1)[0];
  const byBookings = peakHours(hours, 'bookings', 1)[0];
  const window = bestWindow(hours, 'bookings', 3);
  const topDay = fillWeekdays(weekdays).reduce<BreakdownRow | null>((best, r) => (r.net_paise > (best?.net_paise ?? 0) ? r : best), null);
  const paid = hours.reduce((sum, r) => sum + r.paid_bookings, 0);
  const minutes = hours.reduce((sum, r) => sum + r.booked_minutes, 0);

  return [
    byRevenue ? item('peak-revenue', 'Busiest hour by revenue', byRevenue.label, `${formatRupeesShort(byRevenue.value)} earned`) : empty('peak-revenue', 'Busiest hour by revenue'),
    byBookings ? item('peak-bookings', 'Busiest hour by bookings', byBookings.label, countWords(byBookings.value, 'booking', 'bookings')) : empty('peak-bookings', 'Busiest hour by bookings'),
    window
      ? item('peak-window', 'Busiest 3 hours', `${hourLabel(window.from)} to ${hourLabel(window.to % 24)}`, `${Math.round(window.share * 100)}% of bookings`)
      : empty('peak-window', 'Busiest 3 hours'),
    topDay
      ? item('peak-weekday', 'Busiest weekday', FULL_WEEKDAYS[Number(topDay.key)] ?? topDay.label, `${formatRupeesShort(topDay.net_paise)} earned`)
      : empty('peak-weekday', 'Busiest weekday'),
    paid > 0
      ? item('booking-length', 'Typical booking length', minutesLong(Math.round(minutes / paid)), `Across ${countWords(paid, 'paid booking', 'paid bookings')}`)
      : empty('booking-length', 'Typical booking length'),
  ];
}

// ─── Heatmap ───────────────────────────────────────────────────────────────

/** How strongly to colour a square, 0 to 100. Nothing is 0; the busiest square is 100. */
export function heatPercent(value: number, max: number): number {
  if (value <= 0 || max <= 0) return 0;
  return Math.min(100, 8 + Math.round((92 * value) / max));
}

export interface Slot {
  key: string;
  label: string;
  revenuePaise: number;
  bookings: number;
}

/** The best weekday-and-hour slots by one measure, biggest first. Empty slots and unreadable keys are left out. */
export function topSlots(rows: readonly BreakdownRow[], measure: HeatMeasure, count: number): Slot[] {
  const slots: { slot: Slot; order: number; hour: number; value: number }[] = [];
  for (const r of rows) {
    const [dayText, hourText] = r.key.split('-');
    const day = Number(dayText);
    const hour = Number(hourText);
    if (!Number.isInteger(day) || !Number.isInteger(hour) || day < 0 || day > 6 || hour < 0 || hour > 23) continue;
    const value = r[measure];
    if (value <= 0) continue;
    const name = FULL_WEEKDAYS[day] ?? '';
    slots.push({ slot: { key: r.key, label: `${name.slice(0, 3)}, ${hourLabel(hour)}`, revenuePaise: r.net_paise, bookings: r.bookings }, order: WEEK_ORDER.indexOf(day as (typeof WEEK_ORDER)[number]), hour, value });
  }
  return slots
    .sort((a, b) => b.value - a.value || a.order - b.order || a.hour - b.hour)
    .slice(0, count)
    .map((entry) => entry.slot);
}
