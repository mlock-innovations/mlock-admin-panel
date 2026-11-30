'use client';

import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import ErrorBanner from '@/components/shared/ErrorBanner';
import SectionCard from '@/components/shared/SectionCard';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { bookingDetailHref } from '@/utils/entity-links';
import { formatDate } from '@/utils/formatters';
import { useUserActivity } from '../hooks/useUserActivity';
import type { UserActivityEvent } from '../types/activity.types';
import { BookingCalendar } from './BookingCalendar';
import { BookingPatternView } from './BookingPatternView';

const BREAKDOWN_LIMIT = 8;
const RECENT_EVENT_LIMIT = 50;

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// One recent event. When it belongs to a booking, the row opens that booking.
function EventRow({ event }: { event: UserActivityEvent }) {
  const content = (
    <>
      <span className="min-w-0 truncate font-mono text-xs text-foreground">{event.event_type}</span>
      <span className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
        {event.platform ? <span>{capitalise(event.platform)}</span> : null}
        <span className="whitespace-nowrap tabular-nums">{formatDate(event.time)}</span>
        {event.booking_id ? <ChevronRight aria-hidden="true" className="size-4" /> : null}
      </span>
    </>
  );
  return (
    <li className="py-1 first:pt-0 last:pb-0">
      {event.booking_id ? (
        <Link
          href={bookingDetailHref(event.booking_id)}
          aria-label={`Open the booking for ${event.event_type}`}
          className="-mx-2 flex items-center justify-between gap-3 rounded-md px-2 py-1 transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          {content}
        </Link>
      ) : (
        <div className="flex items-center justify-between gap-3 py-1">{content}</div>
      )}
    </li>
  );
}

// What the customer did: when they book (weekly pattern or month calendar), which apps they use and their latest events.
export function UserActivityTab({ userId }: { userId: string }) {
  const { activity, loading, error } = useUserActivity(userId);
  const [view, setView] = useState<'pattern' | 'calendar'>('pattern');

  const platformCounts = useMemo(() => {
    if (!activity) return [];
    const counts = new Map<string, number>();
    for (const event of activity.activity) {
      const platform = event.platform ?? 'unknown';
      counts.set(platform, (counts.get(platform) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [activity]);

  if (loading) {
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }
  if (error) return <ErrorBanner message={error} />;
  if (!activity) return null;

  // Shown even when there are no recent events, because the calendar is also for looking at older months.
  const bookingCard = (
    <SectionCard title={view === 'pattern' ? 'When they book (hour of day, IST)' : 'Bookings by day (IST)'}>
      <div className="space-y-3">
        <div role="group" aria-label="Booking view" className="flex flex-wrap gap-2">
          <Button type="button" size="sm" variant={view === 'pattern' ? 'default' : 'outline'} aria-pressed={view === 'pattern'} onClick={() => setView('pattern')}>
            Last 7 days
          </Button>
          <Button type="button" size="sm" variant={view === 'calendar' ? 'default' : 'outline'} aria-pressed={view === 'calendar'} onClick={() => setView('calendar')}>
            Month calendar
          </Button>
        </div>
        {view === 'pattern' ? <BookingPatternView userId={userId} /> : <BookingCalendar userId={userId} />}
      </div>
    </SectionCard>
  );

  if (activity.activity.length === 0) {
    return (
      <div className="space-y-4">
        {bookingCard}
        <p className="text-sm text-muted-foreground">No activity was recorded for this customer in the last 30 days.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {platformCounts.some(([platform]) => platform !== 'unknown') ? (
        <div className="flex flex-wrap gap-2">
          {platformCounts.map(([platform, count]) => (
            <span key={platform} className="rounded-md border border-border bg-card px-2.5 py-1 text-xs text-muted-foreground">
              <span className="font-medium text-foreground">{capitalise(platform)}</span> {count} {count === 1 ? 'event' : 'events'}
            </span>
          ))}
        </div>
      ) : null}

      {bookingCard}

      {activity.eventCounts.length > 0 ? (
        <SectionCard title="Event breakdown (last 30 days)">
          <ul className="divide-y divide-border">
            {activity.eventCounts.slice(0, BREAKDOWN_LIMIT).map((item) => (
              <li key={item.event_type} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
                <span className="font-mono text-xs text-foreground">{item.event_type}</span>
                <span className="text-xs tabular-nums text-muted-foreground">{item.count}</span>
              </li>
            ))}
          </ul>
        </SectionCard>
      ) : null}

      <SectionCard title="Recent events (last 30 days)">
        <ul className="divide-y divide-border">
          {activity.activity.slice(0, RECENT_EVENT_LIMIT).map((event, index) => (
            <EventRow key={`${event.time}-${index}`} event={event} />
          ))}
        </ul>
      </SectionCard>
    </div>
  );
}
