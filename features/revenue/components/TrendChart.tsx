'use client';

import { useMemo, useState } from 'react';
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import EmptyState from '@/components/shared/EmptyState';
import SegmentedControl, { type SegmentOption } from '@/components/shared/SegmentedControl';
import { COLORS } from '@/utils/constants';
import { formatNumber, formatRupees } from '@/utils/formatters';
import { formatRupeesCompact } from '../lib/report-format';
import type { TrendPoint } from '../lib/report-shape';
import ChartCard from './ChartCard';
import TooltipCard, { type TooltipRow } from './TooltipCard';

type Measure = 'revenue' | 'bookings' | 'running';
type View = 'chart' | 'table';

const MEASURE_OPTIONS: readonly SegmentOption<Measure>[] = [
  { value: 'revenue', label: 'Revenue' },
  { value: 'bookings', label: 'Bookings' },
  { value: 'running', label: 'Running total' },
];
const VIEW_OPTIONS: readonly SegmentOption<View>[] = [
  { value: 'chart', label: 'Chart' },
  { value: 'table', label: 'Table' },
];

interface ChartRow {
  tick: string;
  label: string;
  value: number;
  previous: number | null;
  previousLabel: string | null;
}

function toRows(points: readonly TrendPoint[], measure: Measure): ChartRow[] {
  return points.map((p) => {
    const base = { tick: p.tick, label: p.label, previousLabel: p.previousLabel };
    if (measure === 'bookings') return { ...base, value: p.bookings, previous: p.previousBookings };
    if (measure === 'running') return { ...base, value: p.cumulative, previous: p.previousCumulative };
    return { ...base, value: p.net, previous: p.previousNet };
  });
}

function formatValue(measure: Measure, value: number): string {
  return measure === 'bookings' ? formatNumber(value) : formatRupees(value);
}

interface TrendTooltipProps {
  measure: Measure;
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: unknown }>;
}

function TrendTooltip({ measure, active, payload }: TrendTooltipProps) {
  const row = payload?.[0]?.payload as ChartRow | undefined;
  if (!active || !row) return null;
  const rows: TooltipRow[] = [{ label: 'This period', value: formatValue(measure, row.value), color: COLORS.accent }];
  if (row.previous !== null) rows.push({ label: row.previousLabel ?? 'Previous period', value: formatValue(measure, row.previous), color: COLORS.textFaint });
  return <TooltipCard title={row.label} rows={rows} />;
}

const AXIS_TICK = { fill: COLORS.textFaint, fontSize: 11 };

export default function TrendChart({ points }: { points: readonly TrendPoint[] }) {
  const [measure, setMeasure] = useState<Measure>('revenue');
  const [view, setView] = useState<View>('chart');
  const rows = useMemo(() => toRows(points, measure), [points, measure]);
  const empty = points.every((p) => p.net === 0 && p.bookings === 0);

  return (
    <ChartCard
      title="Trend"
      subtitle="This period against the one before it"
      actions={
        <>
          <SegmentedControl value={measure} onChange={setMeasure} options={MEASURE_OPTIONS} ariaLabel="What to plot" />
          <SegmentedControl value={view} onChange={setView} options={VIEW_OPTIONS} ariaLabel="Chart or table" />
        </>
      }
    >
      {empty ? (
        <EmptyState title="No bookings in this period" description="Try a wider date range or fewer filters." />
      ) : view === 'table' ? (
        <div className="max-h-72 overflow-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">Trend values</caption>
            <thead>
              <tr className="border-b border-border text-left text-xs text-muted-foreground">
                <th className="py-2 pr-4 font-medium">Period</th>
                <th className="py-2 pr-4 text-right font-medium">This period</th>
                <th className="py-2 text-right font-medium">Previous period</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label} className="border-b border-border/60 last:border-b-0">
                  <td className="py-2 pr-4 text-foreground">{row.label}</td>
                  <td className="py-2 pr-4 text-right tabular-nums text-foreground">{formatValue(measure, row.value)}</td>
                  <td className="py-2 text-right tabular-nums text-muted-foreground">{row.previous === null ? '–' : formatValue(measure, row.previous)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <>
          <ul className="mb-3 flex items-center gap-4 text-xs text-muted-foreground">
            <li className="flex items-center gap-1.5"><span aria-hidden="true" className="h-0.5 w-4 rounded-full" style={{ background: COLORS.accent }} />This period</li>
            <li className="flex items-center gap-1.5"><span aria-hidden="true" className="h-0.5 w-4 rounded-full" style={{ background: COLORS.textFaint }} />Previous period</li>
          </ul>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke={COLORS.borderFaint} />
                <XAxis dataKey="tick" tickLine={false} axisLine={{ stroke: COLORS.border }} tick={AXIS_TICK} minTickGap={28} interval="preserveStartEnd" />
                <YAxis
                  width={56}
                  tickLine={false}
                  axisLine={false}
                  tick={AXIS_TICK}
                  allowDecimals={false}
                  tickFormatter={(value: number) => (measure === 'bookings' ? formatNumber(value) : formatRupeesCompact(value))}
                />
                <Tooltip content={<TrendTooltip measure={measure} />} cursor={{ stroke: COLORS.borderStrong, strokeWidth: 1 }} />
                <Line type="monotone" dataKey="previous" stroke={COLORS.textFaint} strokeWidth={2} dot={false} activeDot={false} isAnimationActive={false} />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke={COLORS.accent}
                  strokeWidth={2}
                  fill={COLORS.accent}
                  fillOpacity={0.1}
                  dot={false}
                  activeDot={{ r: 5, fill: COLORS.accent, stroke: COLORS.card, strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </ChartCard>
  );
}
