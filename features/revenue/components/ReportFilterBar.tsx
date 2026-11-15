'use client';

import { Download } from 'lucide-react';
import SegmentedControl, { type SegmentOption } from '@/components/shared/SegmentedControl';
import { cn } from '@/lib/utils';
import type { IntervalChoice, RangePreset, ReportFilters } from '../lib/report-query';
import { hourLabel } from '../lib/report-shape';

const PRESET_OPTIONS: readonly SegmentOption<RangePreset>[] = [
  { value: 'today', label: 'Today' },
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
  { value: 'mtd', label: 'This month' },
  { value: 'custom', label: 'Custom' },
];

const INTERVAL_OPTIONS: readonly { value: IntervalChoice; label: string }[] = [
  { value: 'auto', label: 'Auto interval' },
  { value: 'minute', label: 'Every minute' },
  { value: 'hour', label: 'Hourly' },
  { value: 'day', label: 'Daily' },
  { value: 'week', label: 'Weekly' },
  { value: 'month', label: 'Monthly' },
];

const SIZE_OPTIONS = [
  { value: '', label: 'All sizes' },
  { value: 'small', label: 'Small' },
  { value: 'medium', label: 'Medium' },
  { value: 'large', label: 'Large' },
  { value: 'phone', label: 'Phone' },
] as const;

const FROM_HOURS = Array.from({ length: 24 }, (_, hour) => ({ value: String(hour), label: hourLabel(hour) }));
const TO_HOURS = Array.from({ length: 24 }, (_, index) => {
  const hour = index + 1;
  return { value: String(hour), label: hour === 24 ? 'Midnight' : hourLabel(hour) };
});

const CONTROL = 'h-8 rounded-lg border border-border bg-card px-2 text-xs text-foreground outline-none scheme-light-dark focus-visible:ring-2 focus-visible:ring-ring';

interface ReportFilterBarProps {
  filters: ReportFilters;
  stations: { id: string; name: string }[];
  /** Why the filters cannot be used yet, or null. */
  problem: string | null;
  /** Where the CSV download lives, or null when the filters are not valid. */
  exportHref: string | null;
  onPreset: (preset: RangePreset) => void;
  onChange: (updates: Partial<ReportFilters>) => void;
}

// One row above everything it controls. Every choice takes effect straight away.
export default function ReportFilterBar({ filters, stations, problem, exportHref, onPreset, onChange }: ReportFilterBarProps) {
  return (
    <div className="space-y-3 rounded-2xl border border-border bg-card p-3 shadow-xs">
      <div className="flex flex-wrap items-center gap-3">
        <SegmentedControl value={filters.preset} onChange={onPreset} options={PRESET_OPTIONS} ariaLabel="Date range" />
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <input type="date" aria-label="From date" className={CONTROL} value={filters.from} max={filters.to || undefined} onChange={(e) => onChange({ from: e.target.value, preset: 'custom' })} />
          to
          <input type="date" aria-label="To date" className={CONTROL} value={filters.to} min={filters.from || undefined} onChange={(e) => onChange({ to: e.target.value, preset: 'custom' })} />
        </div>
        {exportHref ? (
          <a href={exportHref} className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <Download className="size-3.5" aria-hidden="true" />
            Export CSV
          </a>
        ) : (
          <span className="ml-auto inline-flex h-8 cursor-not-allowed items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-medium text-muted-foreground opacity-50">
            <Download className="size-3.5" aria-hidden="true" />
            Export CSV
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <select aria-label="Station" className={cn(CONTROL, 'max-w-56')} value={filters.stationId} onChange={(e) => onChange({ stationId: e.target.value })}>
          <option value="">All stations</option>
          {stations.map((station) => (
            <option key={station.id} value={station.id}>{station.name}</option>
          ))}
        </select>
        <select aria-label="Locker size" className={CONTROL} value={filters.lockerSize} onChange={(e) => onChange({ lockerSize: e.target.value })}>
          {SIZE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          Booked between
          <select aria-label="From hour" className={CONTROL} value={filters.hourFrom} onChange={(e) => onChange({ hourFrom: e.target.value })}>
            <option value="">Any hour</option>
            {FROM_HOURS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
          and
          <select aria-label="To hour" className={CONTROL} value={filters.hourTo} onChange={(e) => onChange({ hourTo: e.target.value })}>
            <option value="">Any hour</option>
            {TO_HOURS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </div>
        <select aria-label="Interval" className={CONTROL} value={filters.interval} onChange={(e) => onChange({ interval: e.target.value as IntervalChoice })}>
          {INTERVAL_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
      </div>

      {problem ? <p role="alert" className="text-xs text-destructive">{problem}</p> : null}
    </div>
  );
}
