'use client';

import ErrorBanner from '@/components/shared/ErrorBanner';
import { Skeleton } from '@/components/ui/skeleton';
import { DAY_BOOKINGS_LIMIT } from '../api/user-day-bookings.api';
import { useUserDayBookings } from '../hooks/useUserDayBookings';
import { dayHeading } from '../lib/booking-calendar';
import { UserBookingsTab } from './UserBookingsTab';

interface DayBookingsListProps {
  userId: string;
  /** The chosen day, YYYY-MM-DD. */
  date: string;
  /** How many bookings the calendar counted for this day, to explain any difference. */
  calendarCount: number;
}

// The bookings one customer made on the day chosen in the calendar. Each row opens that booking.
export function DayBookingsList({ userId, date, calendarCount }: DayBookingsListProps) {
  const { bookings, total, error, loading } = useUserDayBookings(userId, date);
  const heading = dayHeading(date);

  return (
    <section aria-label={`Bookings on ${heading}`} className="space-y-3 rounded-xl border border-border bg-muted/30 p-3">
      <h4 className="text-sm font-semibold text-foreground">{heading}</h4>

      {error ? (
        <ErrorBanner message={error} />
      ) : loading ? (
        <Skeleton className="h-16 w-full" />
      ) : (
        <>
          {bookings.length === 0 ? <p className="text-sm text-muted-foreground">No bookings were created on this day.</p> : <UserBookingsTab bookings={bookings} />}
          {total > bookings.length ? (
            <p className="text-xs text-muted-foreground">
              Showing the first {DAY_BOOKINGS_LIMIT} of {total} bookings.
            </p>
          ) : null}
          {total !== calendarCount ? (
            <p className="text-xs text-muted-foreground">
              The calendar counts paid bookings. This list shows every booking created that day, including ones that expired or were cancelled before payment.
            </p>
          ) : null}
        </>
      )}
    </section>
  );
}
