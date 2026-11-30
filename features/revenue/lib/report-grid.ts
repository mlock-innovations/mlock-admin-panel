import { COLORS } from '@/utils/constants';
import type { BreakdownRow } from '../types/report.types';
import { addDays, dayCount, type ReportFilters } from './report-query';
import { bucketKeys, bucketLabel, hourLabel, type HeatMeasure } from './report-shape';
import type { Slot } from './report-when';

// The date-by-hour grid: one row for every date (or week, or month) of the chosen period, one square for every hour.

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const BUCKET_PATTERN = /^\d{4}-\d{2}-\d{2}T/;
const MAX_DATE_ROWS = 31;
const MAX_WEEK_ROW_DAYS = 180;

export type GridUnit = 'day' | 'week' | 'month';

/** What one row stands for: a date for up to 31 days, a week up to 180, a month beyond. */
export function gridUnit(from: string, to: string): GridUnit {
  if (!DATE_PATTERN.test(from) || !DATE_PATTERN.test(to)) return 'day';
  const days = dayCount(from, to);
  if (days <= MAX_DATE_ROWS) return 'day';
  return days <= MAX_WEEK_ROW_DAYS ? 'week' : 'month';
}

/** Identifies the dates and filters a set of rows was fetched for, so rows for an older choice are never drawn. */
export function rangeKey(filters: ReportFilters): string {
  return [filters.from, filters.to, filters.stationId, filters.lockerSize, filters.hourFrom, filters.hourTo].join('|');
}

function rowLabel(key: string, unit: GridUnit): string {
  const label = bucketLabel(key, unit);
  return unit === 'month' ? label : label.replace(/ \d{4}$/, '');
}

export interface GridRow {
  key: string;
  label: string;
  /** 24 values, midnight first. */
  values: number[];
  total: number;
}

export interface Grid {
  unit: GridUnit;
  rows: GridRow[];
  max: number;
  total: number;
}

/** A row for every date, week or month of the period, zeros where nothing was booked. */
export function buildGrid(rows: readonly BreakdownRow[], from: string, to: string, measure: HeatMeasure): Grid {
  const unit = gridUnit(from, to);
  if (!DATE_PATTERN.test(from) || !DATE_PATTERN.test(to)) return { unit, rows: [], max: 0, total: 0 };
  const keys = bucketKeys(`${from}T00:00:00+05:30`, `${addDays(to, 1)}T00:00:00+05:30`, unit);
  const index = new Map(keys.map((key, at) => [key, at]));
  const values = keys.map(() => new Array<number>(24).fill(0));
  for (const r of rows) {
    const [bucket = '', hourText = ''] = r.key.split('|');
    const at = index.get(bucket);
    const hour = Number(hourText);
    const line = at === undefined ? undefined : values[at];
    if (!line || !Number.isInteger(hour) || hour < 0 || hour > 23) continue;
    line[hour] = (line[hour] ?? 0) + r[measure];
  }
  const out = keys.map((key, at): GridRow => {
    const line = values[at] ?? [];
    return { key, label: rowLabel(key, unit), values: line, total: line.reduce((sum, v) => sum + v, 0) };
  });
  return { unit, rows: out, max: Math.max(0, ...out.flatMap((r) => r.values)), total: out.reduce((sum, r) => sum + r.total, 0) };
}

/** The best date-and-hour slots by one measure, biggest first. Empty slots and unreadable keys are left out. */
export function topGridSlots(rows: readonly BreakdownRow[], unit: GridUnit, measure: HeatMeasure, count: number): Slot[] {
  const found: { slot: Slot; value: number; bucket: string; hour: number }[] = [];
  for (const r of rows) {
    const [bucket = '', hourText = ''] = r.key.split('|');
    const hour = Number(hourText);
    const value = r[measure];
    if (!BUCKET_PATTERN.test(bucket) || !Number.isInteger(hour) || hour < 0 || hour > 23 || value <= 0) continue;
    found.push({ slot: { key: r.key, label: `${rowLabel(bucket, unit)}, ${hourLabel(hour)}`, revenuePaise: r.net_paise, bookings: r.bookings }, value, bucket, hour });
  }
  return found
    .sort((a, b) => b.value - a.value || a.bucket.localeCompare(b.bucket) || a.hour - b.hour)
    .slice(0, count)
    .map((entry) => entry.slot);
}

/** One colour that gets stronger with more activity, so colour only ever means "busier". */
export function heatShade(percent: number): string {
  return percent === 0 ? `color-mix(in srgb, ${COLORS.textFaint} 10%, transparent)` : `color-mix(in srgb, ${COLORS.accent} ${percent}%, transparent)`;
}
