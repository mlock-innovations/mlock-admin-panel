'use client';

import { useMemo } from 'react';
import { CalendarDays, Clock, IndianRupee, Lock, Timer, type LucideIcon } from 'lucide-react';
import StatStrip, { type StatItem } from '@/components/shared/StatStrip';
import { Skeleton } from '@/components/ui/skeleton';
import { monthBars } from '../lib/report-period';
import { hourLabel } from '../lib/report-shape';
import { buildHighlights, hourBars, hourWindow, weekdayBars, type HighlightItem } from '../lib/report-when';
import type { BreakdownRow } from '../types/report.types';
import BarsCard from './BarsCard';
import DayHourCard from './DayHourCard';
import HeatmapCard from './HeatmapCard';

const ICONS: Record<HighlightItem['key'], LucideIcon> = {
  'peak-revenue': IndianRupee,
  'peak-bookings': Lock,
  'peak-window': Clock,
  'peak-weekday': CalendarDays,
  'booking-length': Timer,
};

interface WhenTabProps {
  hourRows: readonly BreakdownRow[];
  weekdayRows: readonly BreakdownRow[];
  gridRows: readonly BreakdownRow[];
  /** Month-by-month rows, or null while they load. */
  monthRows: readonly BreakdownRow[] | null;
  /** Date-by-hour rows, or null while they load. */
  dayHourRows: readonly BreakdownRow[] | null;
  /** The chosen dates, as YYYY-MM-DD. */
  from: string;
  to: string;
  /** The "booked between" filter, as typed in the filter row. */
  hourFrom: string;
  hourTo: string;
}

// The When section: the headline answers, bookings by hour, the busiest times grid, by weekday and by month.
// Times are the hour a booking was made, in India time.
export default function WhenTab({ hourRows, weekdayRows, gridRows, monthRows, dayHourRows, from, to, hourFrom, hourTo }: WhenTabProps) {
  const window = hourWindow(hourFrom, hourTo);
  const span = useMemo(() => ({ from: window.from, to: window.to }), [window.from, window.to]);
  const items = useMemo<StatItem[]>(() => buildHighlights(hourRows, weekdayRows).map((entry) => ({ ...entry, icon: ICONS[entry.key], tone: 'info' })), [hourRows, weekdayRows]);
  const hours = useMemo(() => hourBars(hourRows, span), [hourRows, span]);
  const weekdays = useMemo(() => weekdayBars(weekdayRows), [weekdayRows]);
  const months = useMemo(() => (monthRows ? monthBars(monthRows, from, to) : null), [monthRows, from, to]);
  const narrowed = span.to - span.from < 24;

  return (
    <div className="space-y-5">
      <StatStrip items={items} columns={5} />
      <BarsCard
        title="By hour"
        subtitle={narrowed ? `Only bookings made from ${hourLabel(span.from)} to ${hourLabel(span.to % 24)}` : 'The hour of the day a booking was made, India time'}
        bars={hours}
        labelEvery={hours.length > 12 ? 3 : 1}
        rowHeader="Hour"
      />
      {dayHourRows ? <DayHourCard rows={dayHourRows} span={span} from={from} to={to} /> : <Skeleton className="h-96 w-full rounded-2xl" />}
      <HeatmapCard rows={gridRows} span={span} from={from} to={to} />
      <BarsCard title="By weekday" subtitle="The weekday a booking was made, Monday first. Every matching day in the period is added up." bars={weekdays} rowHeader="Weekday" />
      {months ? (
        <BarsCard title="By month" subtitle="Month by month. Only days inside your chosen dates count, so the first and last month can be partial." bars={months} rowHeader="Month" />
      ) : (
        <Skeleton className="h-96 w-full rounded-2xl" />
      )}
    </div>
  );
}
