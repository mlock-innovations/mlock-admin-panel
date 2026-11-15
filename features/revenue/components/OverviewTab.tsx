'use client';

import { useMemo } from 'react';
import { formatDuration, formatNumber, formatPercent, formatRupeesShort } from '@/utils/formatters';
import { meaningOf } from '../lib/glossary';
import { computeKpis } from '../lib/report-math';
import { buildTrend, currentSeriesRows, kpiSeries } from '../lib/report-shape';
import type { SummaryResponse } from '../types/report.types';
import DeltaChip from './DeltaChip';
import KpiTile from './KpiTile';
import MoneyBridge from './MoneyBridge';
import OutcomeBar from './OutcomeBar';
import Sparkline from './Sparkline';
import TrendChart from './TrendChart';

// As many columns as fit, never narrower than 440px, so the tiles fill the width on a big screen and stack on a small one.
const TILE_GRID = { display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 440px), 1fr))' } as const;

// The first section of the Revenue page: the headline number, the six figures behind it, the trend, and where the money goes.
export default function OverviewTab({ summary }: { summary: SummaryResponse }) {
  const kpis = useMemo(() => computeKpis(summary.current), [summary]);
  const before = useMemo(() => computeKpis(summary.previous), [summary]);
  const points = useMemo(() => buildTrend(summary), [summary]);
  const lines = useMemo(() => kpiSeries(currentSeriesRows(summary)), [summary]);
  const days = Math.max(1, Math.round((Date.parse(summary.to) - Date.parse(summary.from)) / 86_400_000));
  const against = `vs previous ${days === 1 ? 'day' : `${days} days`}`;

  return (
    <div className="space-y-5">
      <section aria-label="Net revenue" className="flex flex-wrap items-center gap-x-10 gap-y-6 rounded-2xl border border-border bg-card p-6 shadow-xs">
        <div className="shrink-0" title={meaningOf('Net revenue')}>
          <div className="text-sm text-muted-foreground">Net revenue</div>
          <div className="mt-2 font-semibold tracking-tight text-foreground" style={{ fontSize: 48, lineHeight: 1.05 }}>{formatRupeesShort(kpis.netPaise)}</div>
          <div className="mt-3">
            <DeltaChip current={kpis.netPaise} previous={before.netPaise} label={against} />
          </div>
          <div className="mt-2 text-xs text-muted-foreground">Previous period: {formatRupeesShort(before.netPaise)}. After discounts and refunds.</div>
        </div>
        <div className="min-w-64 flex-1">
          <Sparkline values={points.map((p) => p.net)} previous={points.map((p) => p.previousNet ?? 0)} label="Revenue over the period, with the previous period behind it" height={96} />
        </div>
      </section>

      <div style={TILE_GRID}>
        <KpiTile label="Paid bookings" value={formatNumber(kpis.paidBookings)} hint={meaningOf('Paid booking')} detail={`${formatPercent(kpis.completionRate, true)} of bookings completed`} trend={lines.paidBookings}>
          <DeltaChip current={kpis.paidBookings} previous={before.paidBookings} label={against} />
        </KpiTile>
        <KpiTile label="Average booking value" value={formatRupeesShort(kpis.avgBookingValuePaise)} hint={meaningOf('Average booking value')} detail={`Typical booking lasts ${formatDuration(kpis.avgBookingMinutes)}`} trend={lines.avgBookingValue}>
          <DeltaChip current={kpis.avgBookingValuePaise} previous={before.avgBookingValuePaise} label={against} />
        </KpiTile>
        <KpiTile label="Revenue per booked hour" value={formatRupeesShort(kpis.revenuePerHourPaise)} hint={meaningOf('Revenue per booked hour')} detail="What one hour of a locker earns" trend={lines.revenuePerHour}>
          <DeltaChip current={kpis.revenuePerHourPaise} previous={before.revenuePerHourPaise} label={against} />
        </KpiTile>
        <KpiTile label="Refund rate" value={formatPercent(kpis.refundRate, true)} hint={meaningOf('Refund rate')} detail={`${formatRupeesShort(kpis.refundedPaise)} refunded`} trend={lines.refundRate}>
          <DeltaChip current={kpis.refundRate} previous={before.refundRate} upIsGood={false} label={against} />
        </KpiTile>
        <KpiTile label="Discounts given" value={formatRupeesShort(kpis.discountPaise)} hint={meaningOf('Discounts')} detail={`${formatPercent(kpis.discountRate, true)} of gross booking value`} trend={lines.discounts}>
          <DeltaChip current={kpis.discountPaise} previous={before.discountPaise} upIsGood={false} label={against} />
        </KpiTile>
        <KpiTile label="Lost to cancellations" value={formatRupeesShort(kpis.lostPaise)} hint={meaningOf('Lost revenue')} detail={`${formatPercent(kpis.cancellationRate, true)} of bookings cancelled or expired`} trend={lines.lost}>
          <DeltaChip current={kpis.lostPaise} previous={before.lostPaise} upIsGood={false} label={against} />
        </KpiTile>
      </div>

      <TrendChart points={points} />

      <div className="grid gap-5 lg:grid-cols-2">
        <MoneyBridge kpis={kpis} />
        <OutcomeBar row={summary.current} />
      </div>
    </div>
  );
}
