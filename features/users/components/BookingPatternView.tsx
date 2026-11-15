'use client';

import { BookingTimeHeatmap } from '@/components/shared/BookingTimeHeatmap';
import ErrorBanner from '@/components/shared/ErrorBanner';
import { Skeleton } from '@/components/ui/skeleton';
import { useUserBookingTimes } from '../hooks/useUserBookingTimes';
import type { HeatmapRange } from '../lib/heatmap-range';

// Defined once, outside the component, so the same object is used on every render and the data is not refetched.
const LAST_7_DAYS: HeatmapRange = { kind: 'days', days: 7 };

// Bookings from the last 7 days by weekday and hour of day. Longer history is in the month calendar.
export function BookingPatternView({ userId }: { userId: string }) {
  const times = useUserBookingTimes(userId, LAST_7_DAYS);

  if (times.error) return <ErrorBanner message={times.error} />;
  if (times.loading) return <Skeleton className="h-40 w-full" />;
  return <BookingTimeHeatmap distribution={times.distribution} emptyMessage="No completed bookings in the last 7 days." />;
}
