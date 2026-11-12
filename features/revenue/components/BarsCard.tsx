'use client';

import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import EmptyState from '@/components/shared/EmptyState';
import SegmentedControl, { type SegmentOption } from '@/components/shared/SegmentedControl';
import { COLORS } from '@/utils/constants';
import { formatNumber, formatRupees } from '@/utils/formatters';
import { formatRupeesCompact } from '../lib/report-format';
import { barValue, minutesLong, minutesShort, type BarDatum, type BarMeasure } from '../lib/report-when';
import ChartCard from './ChartCard';
import TooltipCard, { type TooltipRow } from './TooltipCard';

type View = 'chart' | 'table';

const MEASURE_OPTIONS: readonly SegmentOption<BarMeasure>[] = [
  { value: 'revenue', label: 'Revenue' },
  { value: 'bookings', label: 'Bookings' },
  { value: 'length', label: 'Booking length' },
];
const VIEW_OPTIONS: readonly SegmentOption<View>[] = [
  { value: 'chart', label: 'Chart' },
  { value: 'table', label: 'Table' },
];
const MEASURE_NAMES: Record<BarMeasure, string> = { revenue: 'Revenue', bookings: 'Bookings', length: 'Typical length' };
const MEASURE_ORDER: readonly BarMeasure[] = ['revenue', 'bookings', 'length'];
const AXIS_TICK = { fill: COLORS.textFaint, fontSize: 11 };

function formatMeasure(measure: BarMeasure, value: number): string {
  if (measure === 'revenue') return formatRupees(value);
  if (measure === 'bookings') return formatNumber(value);
  return minutesLong(value);
}

function formatAxis(measure: BarMeasure, value: number): string {
  if (measure === 'revenue') return formatRupeesCompact(value);
  if (measure === 'bookings') return formatNumber(value);
  return minutesShort(value);
}

interface ChartDatum extends BarDatum {
  value: number;
}

interface BarTooltipProps {
  measure: BarMeasure;
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: unknown }>;
}

// The hovered figure leads; the other two follow in grey, so one hover answers all three questions.
function BarTooltip({ measure, active, payload }: BarTooltipProps) {
  const datum = payload?.[0]?.payload as ChartDatum | undefined;
  if (!active || !datum) return null;
  const order = [measure, ...MEASURE_ORDER.filter((m) => m !== measure)];
  const rows: TooltipRow[] = order.map((m) => ({ label: MEASURE_NAMES[m], value: formatMeasure(m, barValue(datum, m)), color: m === measure ? COLORS.accent : COLORS.textFaint }));
  return <TooltipCard title={datum.label} rows={rows} />;
}

interface BarsCardProps {
  title: string;
  subtitle: string;
  bars: readonly BarDatum[];
  /** Show a label under every Nth bar, so long rows of labels do not collide. */
  labelEvery?: number;
  /** The first column of the table, such as "Hour". */
  rowHeader: string;
}

// One bar per hour or weekday, with a switch for what the bars measure and a table that holds the same numbers.
export default function BarsCard({ title, subtitle, bars, labelEvery = 1, rowHeader }: BarsCardProps) {
  const [measure, setMeasure] = useState<BarMeasure>('revenue');
  const [view, setView] = useState<View>('chart');
  const data = useMemo<ChartDatum[]>(() => bars.map((bar) => ({ ...bar, value: barValue(bar, measure) })), [bars, measure]);
  const totals = useMemo(
    () => ({
      revenue: bars.reduce((sum, b) => sum + b.revenuePaise, 0),
      bookings: bars.reduce((sum, b) => sum + b.bookings, 0),
      paid: bars.reduce((sum, b) => sum + b.paidBookings, 0),
    }),
    [bars],
  );
  const noBookings = totals.bookings === 0;

  return (
    <ChartCard
      title={title}
      subtitle={subtitle}
      actions={
        <>
          <SegmentedControl value={measure} onChange={setMeasure} options={MEASURE_OPTIONS} ariaLabel={`What to plot, ${title}`} />
          <SegmentedControl value={view} onChange={setView} options={VIEW_OPTIONS} ariaLabel={`Chart or table, ${title}`} />
        </>
      }
    >
      {noBookings ? (
        <EmptyState title="No bookings in this period" description="Try a wider date range or fewer filters." />
      ) : view === 'table' ? (
        <div style={{ maxHeight: 360, overflow: 'auto' }}>
          <table className="w-full text-sm">
            <caption className="sr-only">{title}</caption>
            <thead>
              <tr className="border-b border-border text-left text-xs text-muted-foreground">
                <th className="py-2 pr-4 font-medium">{rowHeader}</th>
                <th className="py-2 pr-4 text-right font-medium">Revenue</th>
                <th className="py-2 pr-4 text-right font-medium">Bookings</th>
                <th className="py-2 pr-4 text-right font-medium">Paid bookings</th>
                <th className="py-2 pr-4 text-right font-medium">Typical length</th>
                <th className="py-2 text-right font-medium">Average booking value</th>
              </tr>
            </thead>
            <tbody>
              {bars.map((bar) => (
                <tr key={bar.key} className="border-b border-border/60">
                  <td className="py-2 pr-4 text-foreground">{bar.label}</td>
                  <td className="py-2 pr-4 text-right tabular-nums text-foreground">{formatRupees(bar.revenuePaise)}</td>
                  <td className="py-2 pr-4 text-right tabular-nums text-foreground">{formatNumber(bar.bookings)}</td>
                  <td className="py-2 pr-4 text-right tabular-nums text-foreground">{formatNumber(bar.paidBookings)}</td>
                  <td className="py-2 pr-4 text-right tabular-nums text-muted-foreground">{bar.paidBookings > 0 ? minutesLong(bar.avgMinutes) : '\u2013'}</td>
                  <td className="py-2 text-right tabular-nums text-muted-foreground">{bar.paidBookings > 0 ? formatRupees(bar.avgValuePaise) : '\u2013'}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="font-medium">
                <td className="py-2 pr-4 text-foreground">Total</td>
                <td className="py-2 pr-4 text-right tabular-nums text-foreground">{formatRupees(totals.revenue)}</td>
                <td className="py-2 pr-4 text-right tabular-nums text-foreground">{formatNumber(totals.bookings)}</td>
                <td className="py-2 pr-4 text-right tabular-nums text-foreground">{formatNumber(totals.paid)}</td>
                <td className="py-2 pr-4" />
                <td className="py-2" />
              </tr>
            </tfoot>
          </table>
        </div>
      ) : (
        <div style={{ height: 288, width: '100%' }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke={COLORS.borderFaint} />
              <XAxis
                dataKey="label"
                interval={0}
                tickLine={false}
                axisLine={{ stroke: COLORS.border }}
                tick={AXIS_TICK}
                tickFormatter={(value: string, index: number) => (index % labelEvery === 0 ? value : '')}
              />
              <YAxis width={56} tickLine={false} axisLine={false} tick={AXIS_TICK} allowDecimals={false} tickFormatter={(value: number) => formatAxis(measure, value)} />
              <Tooltip content={<BarTooltip measure={measure} />} cursor={{ fill: COLORS.borderFaint, fillOpacity: 0.5 }} />
              <Bar dataKey="value" fill={COLORS.accent} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  );
}
