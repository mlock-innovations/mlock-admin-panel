'use client';

import { useMemo } from 'react';
import { CalendarDays, IndianRupee, TrendingUp, Users } from 'lucide-react';
import PageContainer from '@/components/layout/PageContainer';
import StatStrip, { type StatItem } from '@/components/shared/StatStrip';
import { formatNumber, formatRupees } from '@/utils/formatters';
import { useAnalytics } from '../hooks/useAnalytics';
import { bucketLabel, periodLabel, sumBookings, sumRevenuePaise, summariseUsage } from '../lib/analytics-view';
import { ActiveUsersCard } from './ActiveUsersCard';
import { BookingActivityCard } from './BookingActivityCard';
import { RevenueByStationList } from './RevenueByStationList';
import { TopEventsCard } from './TopEventsCard';

export function AnalyticsView() {
  const a = useAnalytics();

  const buckets = useMemo(() => a.usage?.activeUsers ?? [], [a.usage]);
  const summary = useMemo(() => summariseUsage(buckets), [buckets]);
  const days = useMemo(() => a.calendar?.days ?? [], [a.calendar]);
  const calendarYear = a.heatmapView === 'month' ? a.heatmapMonthYear : a.heatmapYear;
  const calendarLabel = periodLabel(a.heatmapView, calendarYear, a.heatmapMonthIndex);

  const stats: StatItem[] = [
    {
      key: 'peak',
      label: `Busiest ${a.interval}`,
      value: summary.peak ? formatNumber(summary.peak.active_users) : '-',
      caption: summary.peak ? `Active users on ${bucketLabel(summary.peak.bucket, a.interval)}` : 'No usage yet',
      icon: TrendingUp,
      tone: 'info',
    },
    {
      key: 'average',
      label: `Average per ${a.interval}`,
      value: a.usage ? String(summary.average) : '-',
      caption: 'Active users',
      icon: Users,
      tone: 'info',
    },
    {
      key: 'bookings',
      label: `Bookings, ${calendarLabel}`,
      value: a.heatmapLoading ? '-' : formatNumber(sumBookings(days)),
      caption: a.stationId ? (a.stations.find((s) => s.id === a.stationId)?.name ?? 'At the chosen station') : 'At all stations',
      icon: CalendarDays,
      tone: 'success',
    },
    {
      key: 'revenue',
      label: 'Revenue, last 30 days',
      value: a.revenueByStation ? formatRupees(sumRevenuePaise(a.revenueByStation.stations)) : '-',
      caption: 'Captured payments, all stations',
      icon: IndianRupee,
      tone: 'success',
    },
  ];

  return (
    <PageContainer>
      <h1 className="sr-only">Analytics</h1>
      <p className="mb-6 text-sm text-muted-foreground">How many customers use the app, when they book, and which stations earn the most.</p>

      <div className="mb-6">
        <StatStrip items={stats} columns={4} />
      </div>

      <div className="space-y-6">
        <ActiveUsersCard buckets={buckets} interval={a.interval} onIntervalChange={a.setInterval} loading={a.loading} error={a.error} />

        <BookingActivityCard
          view={a.heatmapView}
          onViewChange={a.setHeatmapView}
          year={calendarYear}
          monthIndex={a.heatmapMonthIndex}
          currentYear={a.currentYear}
          currentMonthIndex={a.currentMonthIndex}
          onPrev={a.goPrevPeriod}
          onNext={a.goNextPeriod}
          stationId={a.stationId}
          onStationChange={a.setStationId}
          stations={a.stations}
          days={days}
          loading={a.heatmapLoading}
          error={a.heatmapError}
        />

        <div className="grid gap-6 xl:grid-cols-2">
          <RevenueByStationList stations={a.revenueByStation?.stations ?? []} loading={a.revenueLoading} error={a.revenueError} />
          <TopEventsCard events={a.usage?.topEvents ?? []} loading={a.loading} error="" />
        </div>
      </div>
    </PageContainer>
  );
}
