'use client';

import { Fragment, useMemo, useState } from 'react';
import EmptyState from '@/components/shared/EmptyState';
import SegmentedControl, { type SegmentOption } from '@/components/shared/SegmentedControl';
import { formatNumber, formatRupees } from '@/utils/formatters';
import { buildGrid, heatShade, topGridSlots, type GridUnit } from '../lib/report-grid';
import { hourLabel, type HeatMeasure } from '../lib/report-shape';
import { heatPercent, type HourWindow } from '../lib/report-when';
import type { BreakdownRow } from '../types/report.types';
import ChartCard from './ChartCard';

type View = 'chart' | 'table';

const MEASURE_OPTIONS: readonly SegmentOption<HeatMeasure>[] = [
  { value: 'net_paise', label: 'Revenue' },
  { value: 'bookings', label: 'Bookings' },
];
const VIEW_OPTIONS: readonly SegmentOption<View>[] = [
  { value: 'chart', label: 'Chart' },
  { value: 'table', label: 'Table' },
];
const LEGEND_STEPS = [10, 30, 50, 70, 100] as const;
const CELL_HEIGHT = 22;
const LABEL_WIDTH = 96;

const SUBTITLES: Record<GridUnit, string> = {
  day: 'One row for each date you picked, one square for each hour. Darker squares are busier.',
  week: 'One row for each week, Monday first. The first and last week can be partial. Darker squares are busier.',
  month: 'One row for each month. The first and last month can be partial. Darker squares are busier.',
};

interface DayHourCardProps {
  /** The date-by-hour slice of the report. */
  rows: readonly BreakdownRow[];
  span: HourWindow;
  /** The chosen dates, as YYYY-MM-DD. */
  from: string;
  to: string;
}

// The busiest times of the chosen period itself: every date down the side, every hour across. Hover a square to read it.
export default function DayHourCard({ rows, span, from, to }: DayHourCardProps) {
  const [measure, setMeasure] = useState<HeatMeasure>('net_paise');
  const [view, setView] = useState<View>('chart');
  const [hover, setHover] = useState<{ rowIndex: number; hour: number } | null>(null);
  const revenue = useMemo(() => buildGrid(rows, from, to, 'net_paise'), [rows, from, to]);
  const bookings = useMemo(() => buildGrid(rows, from, to, 'bookings'), [rows, from, to]);
  const shown = measure === 'net_paise' ? revenue : bookings;
  const hours = useMemo(() => Array.from({ length: span.to - span.from }, (_, index) => span.from + index), [span.from, span.to]);
  const labelEvery = hours.length > 12 ? 3 : 1;
  const slots = useMemo(() => topGridSlots(rows, shown.unit, measure, 10), [rows, shown.unit, measure]);

  const readout = hover
    ? `${revenue.rows[hover.rowIndex]?.label ?? ''}, ${hourLabel(hover.hour)}: ${formatRupees(revenue.rows[hover.rowIndex]?.values[hover.hour] ?? 0)} and ${formatNumber(bookings.rows[hover.rowIndex]?.values[hover.hour] ?? 0)} bookings`
    : 'Hover a square to see its numbers.';

  return (
    <ChartCard
      title="Busiest times"
      subtitle={SUBTITLES[shown.unit]}
      actions={
        <>
          <SegmentedControl value={measure} onChange={setMeasure} options={MEASURE_OPTIONS} ariaLabel="What to colour, busiest times by date" />
          <SegmentedControl value={view} onChange={setView} options={VIEW_OPTIONS} ariaLabel="Chart or table, busiest times by date" />
        </>
      }
    >
      {shown.total === 0 ? (
        <EmptyState title="No bookings in this period" description="Try a wider date range or fewer filters." />
      ) : view === 'table' ? (
        <div style={{ maxHeight: 360, overflow: 'auto' }}>
          <table className="w-full text-sm">
            <caption className="sr-only">The ten busiest date and hour slots</caption>
            <thead>
              <tr className="border-b border-border text-left text-xs text-muted-foreground">
                <th className="py-2 pr-4 font-medium">Slot</th>
                <th className="py-2 pr-4 text-right font-medium">Revenue</th>
                <th className="py-2 text-right font-medium">Bookings</th>
              </tr>
            </thead>
            <tbody>
              {slots.map((slot) => (
                <tr key={slot.key} className="border-b border-border/60 last:border-b-0">
                  <td className="py-2 pr-4 text-foreground">{slot.label}</td>
                  <td className="py-2 pr-4 text-right tabular-nums text-foreground">{formatRupees(slot.revenuePaise)}</td>
                  <td className="py-2 text-right tabular-nums text-foreground">{formatNumber(slot.bookings)}</td>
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
            aria-label="Grid of bookings by date and hour. The table view lists the busiest slots."
            style={{ display: 'grid', gridTemplateColumns: `${LABEL_WIDTH}px repeat(${hours.length}, minmax(0, 1fr))`, gap: 2 }}
            onMouseLeave={() => setHover(null)}
          >
            <div />
            {hours.map((hour) => (
              <div key={hour} className="text-muted-foreground" style={{ fontSize: 10, textAlign: 'center', whiteSpace: 'nowrap' }}>
                {hour % labelEvery === 0 ? hourLabel(hour) : ''}
              </div>
            ))}
            {shown.rows.map((line, rowIndex) => (
              <Fragment key={line.key}>
                <div className="text-muted-foreground" style={{ fontSize: 11, lineHeight: `${CELL_HEIGHT}px`, whiteSpace: 'nowrap' }}>
                  {line.label}
                </div>
                {hours.map((hour) => (
                  <div
                    key={hour}
                    onMouseEnter={() => setHover({ rowIndex, hour })}
                    style={{ height: CELL_HEIGHT, borderRadius: 4, background: heatShade(heatPercent(line.values[hour] ?? 0, shown.max)) }}
                  />
                ))}
              </Fragment>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-end gap-1.5 text-xs text-muted-foreground">
            Less
            {LEGEND_STEPS.map((step) => (
              <span key={step} aria-hidden="true" style={{ width: 16, height: 12, borderRadius: 3, background: heatShade(step) }} />
            ))}
            More
          </div>
        </>
      )}
    </ChartCard>
  );
}
