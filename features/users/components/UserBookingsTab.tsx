import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import StatusBadge from '@/components/shared/StatusBadge';
import { BOOKING_STATUS_VISUAL } from '@/utils/constants';
import { bookingDetailHref } from '@/utils/entity-links';
import { formatDate, formatRupees } from '@/utils/formatters';
import type { UserBooking } from '../types/user.types';

// The customer's recent bookings. Each row opens that booking on the Bookings page.
export function UserBookingsTab({ bookings }: { bookings: UserBooking[] }) {
  if (bookings.length === 0) {
    return <p className="text-sm text-muted-foreground">This customer has not made any bookings yet.</p>;
  }

  return (
    <ul className="space-y-2">
      {bookings.map((booking) => (
        <li key={booking.id}>
          <Link
            href={bookingDetailHref(booking.id)}
            aria-label={`Open booking ${booking.invoice_number}`}
            className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card px-4 py-3 transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <span className="min-w-0">
              <span className="block font-mono text-sm font-medium text-foreground">{booking.invoice_number}</span>
              <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                {booking.station_name} {'\u00b7'} Locker {booking.locker_number}
              </span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{formatDate(booking.scheduled_start)}</span>
            </span>
            <span className="flex shrink-0 items-center gap-3">
              <span className="flex flex-col items-end gap-1">
                <span className="text-sm font-semibold tabular-nums text-foreground">{formatRupees(booking.final_amount_paise)}</span>
                <StatusBadge status={BOOKING_STATUS_VISUAL[booking.status] ?? 'inactive'} label={booking.status} />
              </span>
              <ChevronRight aria-hidden="true" className="size-4 text-muted-foreground" />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
