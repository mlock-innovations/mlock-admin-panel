import type { DataTableColumn } from '@/components/data-table/DataTable';
import RowViewButton from '@/components/data-table/RowViewButton';
import { CountdownPill } from '@/components/shared/CountdownPill';
import EntityCell from '@/components/shared/EntityCell';
import StatusBadge from '@/components/shared/StatusBadge';
import ToneTag from '@/components/shared/ToneTag';
import { isDemoRecord } from '@/lib/demo';
import { BOOKING_STATUS_VISUAL } from '@/utils/constants';
import { formatDate, formatDateOnly, formatDuration, formatRupees, formatShortId } from '@/utils/formatters';
import type { Booking } from '../types/booking.types';

export function buildBookingColumns(onOpen: (booking: Booking) => void): DataTableColumn<Booking>[] {
  return [
    {
      key: 'booking',
      header: 'Booking',
      render: (booking) => (
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-medium text-foreground">{booking.invoice_number ?? formatShortId(booking.id)}</span>
            {isDemoRecord(booking) ? <ToneTag tone="warning">Demo</ToneTag> : null}
          </div>
          <div className="mt-0.5 text-xs text-muted-foreground">{formatDateOnly(booking.created_at)}</div>
        </div>
      ),
    },
    {
      key: 'user',
      header: 'User',
      render: (booking) => (
        <EntityCell
          primary={booking.user_name || 'Unnamed user'}
          secondary={booking.user_phone || 'No phone on file'}
        />
      ),
    },
    {
      key: 'station',
      header: 'Station',
      render: (booking) => <EntityCell primary={booking.station_name} secondary={`Locker ${booking.locker_number}`} />,
    },
    {
      key: 'status',
      header: 'Status',
      render: (booking) => <StatusBadge status={BOOKING_STATUS_VISUAL[booking.status] ?? 'inactive'} label={booking.status} />,
    },
    {
      key: 'time',
      header: 'Time',
      render: (booking) => (
        <div className="min-w-0">
          <div className="whitespace-nowrap text-sm text-foreground">{formatDate(booking.scheduled_start)}</div>
          {booking.status === 'active' ? (
            <div className="mt-1">
              <CountdownPill scheduledStart={booking.scheduled_start} scheduledEnd={booking.scheduled_end} />
            </div>
          ) : null}
        </div>
      ),
    },
    {
      key: 'duration',
      header: 'Duration',
      render: (booking) => <span className="whitespace-nowrap text-muted-foreground">{formatDuration(booking.duration_minutes)}</span>,
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (booking) => <span className="whitespace-nowrap font-medium text-foreground">{formatRupees(booking.final_amount_paise)}</span>,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      className: 'w-24',
      render: (booking) => <RowViewButton ariaLabel={`View booking ${booking.invoice_number ?? formatShortId(booking.id)}`} onView={() => onOpen(booking)} />,
    },
  ];
}
