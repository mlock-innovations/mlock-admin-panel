'use client';

import { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import ErrorBanner from '@/components/shared/ErrorBanner';
import SegmentedControl, { type SegmentOption } from '@/components/shared/SegmentedControl';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import ChartCard from '@/features/revenue/components/ChartCard';
import { COLORS } from '@/utils/constants';
import { formatNumber } from '@/utils/formatters';
import { canGoNext, periodLabel, sumBookings, uniqueLabels, type CalendarView } from '../lib/analytics-view';
import { HEAT_COLORS } from '../lib/heat-colors';
import type { DailyBookingCount } from '../types/analytics.types';
import { CalendarMonthGrid } from './CalendarMonthGrid';
import { CalendarYearHeatmap } from './CalendarYearHeatmap';

const VIEW_OPTIONS: readonly SegmentOption<CalendarView>[] = [
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
];
const STATION_SELECT_ID = 'analytics-station';

interface BookingActivityCardProps {
  view: CalendarView;
  onViewChange: (view: CalendarView) => void;
  year: number;
  monthIndex: number;
  currentYear: number;
  currentMonthIndex: number;
  onPrev: () => void;
  onNext: () => void;
  stationId: string;
  onStationChange: (stationId: string) => void;
  stations: ReadonlyArray<{ id: string; name: string }>;
  days: readonly DailyBookingCount[];
  loading: boolean;
  error: string;
}

function HeatLegend() {
  return (
    <div className="mt-4 flex items-center justify-end gap-2 text-xs text-muted-foreground">
      <span>Fewer</span>
      {HEAT_COLORS.map((color, index) => (
        <span key={index} aria-hidden="true" className="size-3.5 rounded" style={{ background: color, border: `1px solid ${COLORS.borderFaint}` }} />
      ))}
      <span>More</span>
    </div>
  );
}

export function BookingActivityCard({
  view, onViewChange, year, monthIndex, currentYear, currentMonthIndex, onPrev, onNext,
  stationId, onStationChange, stations, days, loading, error,
}: BookingActivityCardProps) {
  const label = periodLabel(view, year, monthIndex);
  const total = useMemo(() => sumBookings(days), [days]);
  const stationNames = useMemo(() => uniqueLabels(stations), [stations]);
  const unit = view === 'month' ? 'month' : 'year';

  return (
    <ChartCard
      title="Booking activity"
      subtitle="How many bookings were made on each day. The station choice applies to this calendar only."
      actions={
        <>
          <label className="sr-only" htmlFor={STATION_SELECT_ID}>Station</label>
          <select
            id={STATION_SELECT_ID}
            value={stationId}
            onChange={(event) => onStationChange(event.target.value)}
            className="h-8 max-w-48 rounded-lg border border-border bg-card px-2.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">All stations</option>
            {stations.map((station, index) => (
              <option key={station.id} value={station.id}>{stationNames[index] ?? station.name}</option>
            ))}
          </select>
          <SegmentedControl value={view} onChange={onViewChange} options={VIEW_OPTIONS} ariaLabel="Show a month or a year" />
          <div className="flex items-center gap-1">
            <Button type="button" variant="outline" size="icon" aria-label={`Previous ${unit}`} onClick={onPrev}>
              <ChevronLeft aria-hidden="true" />
            </Button>
            <span className="min-w-28 text-center text-sm font-medium text-foreground">{label}</span>
            <Button type="button" variant="outline" size="icon" aria-label={`Next ${unit}`} onClick={onNext} disabled={!canGoNext(view, year, monthIndex, currentYear, currentMonthIndex)}>
              <ChevronRight aria-hidden="true" />
            </Button>
          </div>
        </>
      }
    >
      {error ? <ErrorBanner message={error} /> : null}
      {loading ? (
        <Skeleton className="h-80 w-full" />
      ) : (
        <>
          <p className="mb-4 text-sm text-muted-foreground">
            <span className="font-semibold tabular-nums text-foreground">{formatNumber(total)}</span> {total === 1 ? 'booking' : 'bookings'} in {label}
            {total === 0 ? '. Try another month or station.' : ''}
          </p>
          {view === 'month' ? <CalendarMonthGrid year={year} month={monthIndex + 1} days={days} /> : <CalendarYearHeatmap year={year} days={days} />}
          {view === 'month' ? <HeatLegend /> : null}
        </>
      )}
    </ChartCard>
  );
}
