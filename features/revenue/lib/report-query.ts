import type { RevenueDimension, TimeUnit } from '../types/report.types';
import type { ReportSection } from './report-sections';

// The filter row above the report, and how it turns into a request. Dates are India days (YYYY-MM-DD).

export type RangePreset = 'today' | '7d' | '30d' | '90d' | 'mtd' | 'custom';
export type IntervalChoice = 'auto' | TimeUnit;

export type ReportFilters = {
  preset: RangePreset;
  /** First day, included. */
  from: string;
  /** Last day, included. */
  to: string;
  /** Station id, or '' for all stations. */
  stationId: string;
  /** Locker size, or '' for all sizes. */
  lockerSize: string;
  /** Hour window in India time, 0 to 24. Both '' for the whole day. */
  hourFrom: string;
  hourTo: string;
  interval: IntervalChoice;
};

export const MAX_RANGE_DAYS = 800;
/** The backend refuses a trend with more buckets than this. */
export const MAX_BUCKETS = 1500;

const DAY_MS = 86_400_000;
const INDIA_OFFSET_MS = 19_800_000; // +05:30
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const BUCKETS_PER_DAY: Record<TimeUnit, number> = { minute: 1440, hour: 24, day: 1, week: 1 / 7, month: 1 / 30 };

function utcDay(date: string): number {
  return Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)));
}

export function addDays(date: string, days: number): string {
  return new Date(utcDay(date) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Days in the range, counting both ends. */
export function dayCount(from: string, to: string): number {
  return Math.round((utcDay(to) - utcDay(from)) / DAY_MS) + 1;
}

/** Today's date in India, whatever the browser's own time zone is. */
export function todayInIndia(now: Date): string {
  return new Date(now.getTime() + INDIA_OFFSET_MS).toISOString().slice(0, 10);
}

export function presetRange(preset: Exclude<RangePreset, 'custom'>, now: Date): { from: string; to: string } {
  const today = todayInIndia(now);
  switch (preset) {
    case 'today':
      return { from: today, to: today };
    case '7d':
      return { from: addDays(today, -6), to: today };
    case '30d':
      return { from: addDays(today, -29), to: today };
    case '90d':
      return { from: addDays(today, -89), to: today };
    case 'mtd':
      return { from: today.slice(0, 8) + '01', to: today };
  }
}

export function initialFilters(now: Date): ReportFilters {
  return { preset: '30d', ...presetRange('30d', now), stationId: '', lockerSize: '', hourFrom: '', hourTo: '', interval: 'auto' };
}

/** Picking a preset moves the dates and keeps every other filter. Picking custom keeps the dates. */
export function applyPreset(filters: ReportFilters, preset: RangePreset, now: Date): ReportFilters {
  if (preset === 'custom') return { ...filters, preset };
  return { ...filters, preset, ...presetRange(preset, now) };
}

/** A bucket size that keeps a chart readable for this many days. Matches the backend's own default. */
function defaultInterval(days: number): TimeUnit {
  if (days <= 2) return 'hour';
  if (days <= 90) return 'day';
  if (days <= 400) return 'week';
  return 'month';
}

export function effectiveInterval(filters: ReportFilters): TimeUnit {
  if (filters.interval !== 'auto') return filters.interval;
  if (!DATE_PATTERN.test(filters.from) || !DATE_PATTERN.test(filters.to)) return 'day';
  return defaultInterval(dayCount(filters.from, filters.to));
}

function hourProblem(filters: ReportFilters): string | null {
  const hasFrom = filters.hourFrom.trim() !== '';
  const hasTo = filters.hourTo.trim() !== '';
  if (!hasFrom && !hasTo) return null;
  if (hasFrom !== hasTo) return 'Set both hours, or clear both';
  const from = Number(filters.hourFrom);
  const to = Number(filters.hourTo);
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to > 24) return 'Hours must be whole numbers from 0 to 24';
  if (from >= to) return 'The first hour must be before the second';
  return null;
}

/** A plain-words reason the filters cannot be sent, or null when they are fine. */
export function validateFilters(filters: ReportFilters): string | null {
  if (!DATE_PATTERN.test(filters.from) || !DATE_PATTERN.test(filters.to)) return 'Pick a start and an end date';
  const days = dayCount(filters.from, filters.to);
  if (days < 1) return 'The end date is before the start date';
  if (days > MAX_RANGE_DAYS) return `Pick a range of ${MAX_RANGE_DAYS} days or less`;
  const hours = hourProblem(filters);
  if (hours) return hours;
  const unit = effectiveInterval(filters);
  if (days * BUCKETS_PER_DAY[unit] > MAX_BUCKETS) return `The ${unit} interval is too fine for that range. Pick a larger one.`;
  return null;
}

/** The query string for one part of the report. The window runs from India midnight to the midnight after the last day. */
export function buildReportQuery(section: ReportSection, filters: ReportFilters, options: { by?: RevenueDimension } = {}): string {
  const params = new URLSearchParams();
  params.set('section', section);
  params.set('from', `${filters.from}T00:00:00+05:30`);
  params.set('to', `${addDays(filters.to, 1)}T00:00:00+05:30`);
  params.set('interval', effectiveInterval(filters));
  if (filters.stationId) params.set('stationId', filters.stationId);
  if (filters.lockerSize) params.set('lockerSize', filters.lockerSize);
  if (filters.hourFrom.trim() !== '' && filters.hourTo.trim() !== '') {
    params.set('hourFrom', filters.hourFrom.trim());
    params.set('hourTo', filters.hourTo.trim());
  }
  if (options.by) params.set('by', options.by);
  return params.toString();
}
