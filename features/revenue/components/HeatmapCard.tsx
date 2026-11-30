'use client';

import { Fragment, useMemo, useState } from 'react';
import EmptyState from '@/components/shared/EmptyState';
import SegmentedControl, { type SegmentOption } from '@/components/shared/SegmentedControl';
import { COLORS } from '@/utils/constants';
import { formatRupees } from '@/utils/formatters';
import { averageRows, hasWeeklyPattern, heatNote, weekdayOccurrences, type HeatMode } from '../lib/report-period';
import { buildHeatmap, hourLabel, type HeatMeasure } from '../lib/report-shape';
import { heatPercent, topSlots, type HourWindow } from '../lib/report-when';
import type { BreakdownRow } from '../types/report.types';
import ChartCard from './ChartCard';

type View = 'chart' | 'table';

const MEASURE_OPTIONS: readonly SegmentOption<HeatMeasure>[] = [
  { value: 'net_paise', label: 'Revenue' },
  { value: 'bookings', label: 'Bookings' },
];
const MODE_OPTIONS: readonly SegmentOption<HeatMode>[] = [
  { value: 'average', label: 'Per day' },
  { value: 'total', label: 'Added up' },
];
const VIEW_OPTIONS: readonly SegmentOption<View>[] = [
  { value: 'chart', label: 'Chart' },
  { value: 'table', label: 'Table' },
];
const LEGEND_STEPS = [10, 30, 50, 70, 100] as const;
const CELL_HEIGHT = 28;
const LABEL_WIDTH = 44;

function formatCount(value: number): string {
  return value.toLocaleString('en-IN', { maximumFractionDigits: 1 });
}

// One colour that gets stronger with more activity, so colour only ever means "busier".
function shade(percent: number): string {
  return percent === 0
    ? `color-mix(in srgb, ${COLORS.textFaint} 10%, transparent)`
    : `color-mix(in srgb, ${COLORS.accent} ${percent}%, transparent)`;
}

interface HeatmapCardProps {
  /** The weekday-and-hour slices of the report. */
  rows: readonly BreakdownRow[];
  span: HourWindow;
  /** The chosen dates, as YYYY-MM-DD. */
  from: string;
  to: string;
}

// Weekday against hour of the day, for the chosen dates. Hover a square to read its numbers; the table lists the best slots.
export default function HeatmapCard({ rows, span, from, to }: HeatmapCardProps) {
  const [measure, setMeasure] = useState<HeatMeasure>('net_paise');
  const [mode, setMode] = useState<HeatMode>('average');
  const [view, setView] = useState<View>('chart');
  const [hover, setHover] = useState<{ dayIndex: number; hour: number } | null>(null);
  const occurrences = useMemo(() => weekdayOccurrences(from, to), [from, to]);
  const shownRows = useMemo(() => (mode === 'average' ? averageRows(rows, occurrences) : rows), [rows, occurrences, mode]);
  const revenue = useMemo(() => buildHeatmap(shownRows, 'net_paise'), [shownRows]);
  const bookings = useMemo(() => buildHeatmap(shownRows, 'bookings'), [shownRows]);
  const shown = measure === 'net_paise' ? revenue : bookings;
  const hours = useMemo(() => Array.from({ length: span.to - span.from }, (_, index) => span.from + index), [span.from, span.to]);
  const labelEvery = hours.length > 12 ? 3 : 1;
  const slots = useMemo(() => topSlots(shownRows, measure, 10), [shownRows, measure]);
  const enoughDays = hasWeeklyPattern(from, to);
  const perDay = mode === 'average';

  const readout = hover
    ? `${revenue.days[hover.dayIndex]?.label ?? ''}, ${hourLabel(hover.hour)}: ${formatRupees(revenue.days[hover.dayIndex]?.values[hover.hour] ?? 0)} and ${formatCount(bookings.days[hover.dayIndex]?.values[hover.hour] ?? 0)} bookings${perDay ? ' on a typical day' : ''}`
    : 'Hover a square to see its numbers.';

  return (
    <ChartCard
      title="Typical week"
      subtitle={enoughDays ? `${heatNote(from, to, mode)} Darker squares are busier.` : 'Weekday against hour of the day'}
      actions={
        enoughDays ? (
          <>
            <SegmentedControl value={measure} onChange={setMeasure} options={MEASURE_OPTIONS} ariaLabel="What to colour, busiest times" />
            <SegmentedControl value={mode} onChange={setMode} options={MODE_OPTIONS} ariaLabel="Per day or added up, busiest times" />
            <SegmentedControl value={view} onChange={setView} options={VIEW_OPTIONS} ariaLabel="Chart or table, busiest times" />
          </>
        ) : null
      }
    >
      {!enoughDays ? (
        <EmptyState title="Too short for a weekly pattern" description="Choose 7 days or longer. For a single day, see By hour above." />
      ) : shown.total === 0 ? (
        <EmptyState title="No bookings in this period" description="Try a wider date range or fewer filters." />
      ) : view === 'table' ? (
        <div style={{ maxHeight: 360, overflow: 'auto' }}>
          <table className="w-full text-sm">
            <caption className="sr-only">The ten busiest weekday and hour slots</caption>
            <thead>
              <tr className="border-b border-border text-left text-xs text-muted-foreground">
                <th className="py-2 pr-4 font-medium">Slot</th>
                <th className="py-2 pr-4 text-right font-medium">{perDay ? 'Revenue per day' : 'Revenue'}</th>
                <th className="py-2 text-right font-medium">{perDay ? 'Bookings per day' : 'Bookings'}</th>
              </tr>
            </thead>
            <tbody>
              {slots.map((slot) => (
                <tr key={slot.key} className="border-b border-border/60 last:border-b-0">
                  <td className="py-2 pr-4 text-foreground">{slot.label}</td>
                  <td className="py-2 pr-4 text-right tabular-nums text-foreground">{formatRupees(slot.revenuePaise)}</td>
                  <td className="py-2 text-right tabular-nums text-foreground">{formatCount(slot.bookings)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <>
          <p className="mb-3 text-xs text-muted-foreground" style={{ minHeight: 16 }} aria-live="polite">
            {readout}
          </p>
          <div
            role="img"
            aria-label="Heatmap of bookings by weekday and hour. The table view lists the same numbers."
            style={{ display: 'grid', gridTemplateColumns: `${LABEL_WIDTH}px repeat(${hours.length}, minmax(0, 1fr))`, gap: 2 }}
            onMouseLeave={() => setHover(null)}
          >
            <div />
            {hours.map((hour) => (
              <div key={hour} className="text-muted-foreground" style={{ fontSize: 10, textAlign: 'center', whiteSpace: 'nowrap' }}>
                {hour % labelEvery === 0 ? hourLabel(hour) : ''}
              </div>
            ))}
            {shown.days.map((day, dayIndex) => (
              <Fragment key={day.day}>
                <div className="text-muted-foreground" style={{ fontSize: 11, lineHeight: `${CELL_HEIGHT}px` }}>
                  {day.label}
                </div>
                {hours.map((hour) => {
                  const value = day.values[hour] ?? 0;
                  return (
                    <div
                      key={hour}
                      onMouseEnter={() => setHover({ dayIndex, hour })}
                      style={{ height: CELL_HEIGHT, borderRadius: 4, background: shade(heatPercent(value, shown.max)) }}
                    />
                  );
                })}
              </Fragment>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-end gap-1.5 text-xs text-muted-foreground">
            Less
            {LEGEND_STEPS.map((step) => (
              <span key={step} aria-hidden="true" style={{ width: 16, height: 12, borderRadius: 3, background: shade(step) }} />
            ))}
            More
          </div>
        </>
      )}
    </ChartCard>
  );
}
