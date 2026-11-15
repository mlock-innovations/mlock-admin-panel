'use client';

import { useMemo } from 'react';
import { Activity, CircleCheck, CircleX, ClipboardList, TriangleAlert, type LucideIcon } from 'lucide-react';
import StatStrip, { type StatItem } from '@/components/shared/StatStrip';
import { Skeleton } from '@/components/ui/skeleton';
import { buildBookingStats, type BookingStatKey, type BookingsSummary } from '../lib/bookings-summary';

const ICONS: Record<BookingStatKey, LucideIcon> = {
  total: ClipboardList,
  active: Activity,
  completed: CircleCheck,
  closed: CircleX,
  disputed: TriangleAlert,
};

interface BookingsSummaryCardsProps {
  summary: BookingsSummary | null;
  loading: boolean;
}

// The five cards above the Bookings table. If the totals could not be loaded the
// cards are simply left out, so the list below keeps working.
export function BookingsSummaryCards({ summary, loading }: BookingsSummaryCardsProps) {
  const items = useMemo<StatItem[]>(
    () =>
      summary
        ? buildBookingStats(summary).map((stat) => ({
            key: stat.key,
            label: stat.label,
            value: stat.value,
            caption: stat.caption,
            icon: ICONS[stat.key],
            tone: stat.tone,
          }))
        : [],
    [summary],
  );

  if (loading) return <Skeleton className="mb-6 h-[116px] w-full rounded-2xl" />;
  if (!summary) return null;
  return (
    <div className="mb-6">
      <StatStrip items={items} />
    </div>
  );
}
