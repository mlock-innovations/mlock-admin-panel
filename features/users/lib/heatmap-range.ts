// ─── Heatmap range ────────────────────────────────────────────────────────────
// What each choice of the booking-time heatmap means as a start and end time.
// Pure functions with no React or network, so they can be tested directly.
// Months run from midnight on the 1st to midnight on the 1st of the next month in
// India time (+05:30), the same boundaries the backend's booking calendar uses.

const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;
const IST_OFFSET_MS = 330 * MINUTE_MS;

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const;

export type HeatmapDays = 7 | 30 | 90;

/** The "last N days" choices, in the order they are shown. */
export const HEATMAP_PRESET_DAYS: readonly HeatmapDays[] = [7, 30, 90];

export type HeatmapRange = { kind: 'days'; days: HeatmapDays } | { kind: 'month'; year: number; month: number };

/** What the heatmap shows until the admin picks something else: the last 30 days. */
export const DEFAULT_HEATMAP_RANGE: HeatmapRange = { kind: 'days', days: 30 };

export interface HeatmapWindow {
  from: Date;
  to: Date;
}

/** The calendar year and month (1 to 12) it is right now in India. */
export function istYearMonth(now: Date): { year: number; month: number } {
  const shifted = new Date(now.getTime() + IST_OFFSET_MS);
  return { year: shifted.getUTCFullYear(), month: shifted.getUTCMonth() + 1 };
}

// Midnight India time at the start of the given month. A month of 13 means January of the next year.
function istMonthStart(year: number, month: number): Date {
  return new Date(Date.UTC(year, month - 1, 1) - IST_OFFSET_MS);
}

/** The start and end time to ask the server for. */
export function heatmapWindow(range: HeatmapRange, now: Date): HeatmapWindow {
  if (range.kind === 'days') {
    return { from: new Date(now.getTime() - range.days * DAY_MS), to: new Date(now.getTime()) };
  }
  return { from: istMonthStart(range.year, range.month), to: istMonthStart(range.year, range.month + 1) };
}

/** The current month as a range. */
export function currentMonthRange(now: Date): HeatmapRange {
  const { year, month } = istYearMonth(now);
  return { kind: 'month', year, month };
}

/** True when there is a later month to step to, which is never past the current month. */
export function canStepForward(range: HeatmapRange, now: Date): boolean {
  if (range.kind !== 'month') return false;
  const current = istYearMonth(now);
  return range.year * 12 + range.month < current.year * 12 + current.month;
}

/**
 * Moves a month range one month back (-1) or forward (+1). A "last N days" range steps
 * from the current month. Stepping forward past the current month changes nothing.
 */
export function stepMonth(range: HeatmapRange, delta: 1 | -1, now: Date): HeatmapRange {
  if (range.kind !== 'month') return currentMonthRange(now);
  if (delta === 1 && !canStepForward(range, now)) return range;
  const total = range.year * 12 + (range.month - 1) + delta;
  return { kind: 'month', year: Math.floor(total / 12), month: (total % 12) + 1 };
}

/** "October 2026". */
export function monthLabel(year: number, month: number): string {
  return `${MONTH_NAMES[month - 1] ?? ''} ${year}`;
}

/** A short text key that is the same for the same choice, e.g. "days-30" or "month-2026-10". */
export function heatmapRangeKey(range: HeatmapRange): string {
  return range.kind === 'days' ? `days-${range.days}` : `month-${range.year}-${String(range.month).padStart(2, '0')}`;
}
