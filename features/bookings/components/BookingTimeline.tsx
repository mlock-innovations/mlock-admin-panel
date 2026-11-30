// ─── BookingTimeline ──────────────────────────────────────────────────────────
// The vertical timeline of everything that happened to one booking.
// Receives events as props — no data fetching. Titles, colours, icons and gaps come from the tested booking-timeline lib.

'use client';

import { Fragment } from 'react';
import { Check, CreditCard, DoorClosed, DoorOpen, IndianRupee, Lock, LogOut, ShieldAlert, X, Clock, Circle, type LucideIcon } from 'lucide-react';
import IconTile from '@/components/shared/IconTile';
import { formatDateOnly, formatTimeOnly } from '@/utils/formatters';
import { describeEvent, elapsedBetween, sortEventsByTime, statusChangeLabel, type TimelineIcon } from '../lib/booking-timeline';
import type { BookingEvent } from '../types/booking.types';

const ICONS: Record<TimelineIcon, LucideIcon> = {
  locker: Lock,
  payment: CreditCard,
  confirmed: Check,
  'door-open': DoorOpen,
  'door-closed': DoorClosed,
  checkout: LogOut,
  cancelled: X,
  expired: Clock,
  charge: IndianRupee,
  admin: ShieldAlert,
  other: Circle,
};

interface BookingTimelineProps {
  events: BookingEvent[];
}

export function BookingTimeline({ events }: BookingTimelineProps) {
  if (events.length === 0) {
    return <p className="text-sm text-muted-foreground">No events recorded for this booking.</p>;
  }

  const ordered = sortEventsByTime(events);
  const gaps = elapsedBetween(ordered);

  return (
    <ol aria-label="Booking timeline">
      {ordered.map((event, index) => {
        const display = describeEvent(event.event_type);
        const isLast = index === ordered.length - 1;
        const day = formatDateOnly(event.created_at);
        const showDay = index === 0 || day !== formatDateOnly(ordered[index - 1]?.created_at ?? event.created_at);
        const change = statusChangeLabel(event.from_status, event.to_status);
        const gap = gaps[index];
        const hasDetails = Object.keys(event.metadata ?? {}).length > 0;

        return (
          <Fragment key={event.id}>
            {showDay ? <li className="pb-3 text-xs font-medium text-muted-foreground">{day}</li> : null}
            <li className="relative flex gap-3 pb-5 last:pb-0">
              {!isLast ? <span aria-hidden="true" className="absolute top-9 bottom-1 left-4 w-px -translate-x-1/2 bg-border" /> : null}
              <IconTile icon={ICONS[display.icon]} tone={display.tone} size={32} />
              <div className="min-w-0 flex-1 pt-0.5">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-sm font-medium text-foreground">{display.title}</span>
                  <time dateTime={event.created_at} className="shrink-0 text-xs tabular-nums text-muted-foreground">
                    {formatTimeOnly(event.created_at)}
                  </time>
                </div>
                {change ? (
                  <span className="mt-1 inline-flex items-center rounded-md bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">{change}</span>
                ) : null}
                <div className="mt-0.5 text-xs text-muted-foreground">
                  by {event.triggered_by.replace(/_/g, ' ')}
                  {gap ? ` \u00b7 ${gap} later` : ''}
                </div>
                {hasDetails ? (
                  <details className="mt-1.5">
                    <summary className="cursor-pointer text-xs text-muted-foreground hover:text-foreground">Details</summary>
                    <pre className="mt-1.5 overflow-x-auto rounded-md bg-muted/50 p-2 text-xs whitespace-pre-wrap text-foreground">
                      {JSON.stringify(event.metadata, null, 2)}
                    </pre>
                  </details>
                ) : null}
              </div>
            </li>
          </Fragment>
        );
      })}
    </ol>
  );
}
