// ─── BookingsTable ────────────────────────────────────────────────────────────
// Renders the bookings list as a table.
// Receives bookings as props — no data fetching here.
// Fires onRowClick when a row is selected.

'use client';

import { BookingStatusBadge } from './BookingStatusBadge';
import { formatDate, formatRupees, formatShortId } from '@/utils/formatters';
import { COLORS } from '@/utils/constants';
import type { Booking } from '../types/booking.types';

interface BookingsTableProps {
  bookings: Booking[];
  selectedId: string | null;
  onRowClick: (booking: Booking) => void;
}

const COL_WIDTHS = {
  invoice:  '140px',
  user:     '160px',
  station:  '160px',
  locker:   '80px',
  status:   '100px',
  start:    '150px',
  duration: '80px',
  amount:   '100px',
};

export function BookingsTable({
  bookings,
  selectedId,
  onRowClick,
}: BookingsTableProps) {
  if (bookings.length === 0) {
    return (
      <div style={{
        padding: '48px',
        textAlign: 'center',
        color: COLORS.textFaint,
        fontSize: '13px',
      }}>
        No bookings found
      </div>
    );
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{
        width: '100%',
        borderCollapse: 'collapse',
        fontSize: '13px',
      }}>
        <thead>
          <tr style={{ borderBottom: `1px solid ${COLORS.border}` }}>
            {[
              ['Invoice',  COL_WIDTHS.invoice],
              ['User',     COL_WIDTHS.user],
              ['Station',  COL_WIDTHS.station],
              ['Locker',   COL_WIDTHS.locker],
              ['Status',   COL_WIDTHS.status],
              ['Start',    COL_WIDTHS.start],
              ['Duration', COL_WIDTHS.duration],
              ['Amount',   COL_WIDTHS.amount],
            ].map(([label, width]) => (
              <th
                key={label}
                style={{
                  padding: '10px 16px',
                  textAlign: 'left',
                  fontSize: '11px',
                  fontWeight: '600',
                  color: COLORS.textFaint,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  width,
                  whiteSpace: 'nowrap',
                }}
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {bookings.map((booking) => {
            const isSelected = booking.id === selectedId;
            return (
              <tr
                key={booking.id}
                onClick={() => onRowClick(booking)}
                style={{
                  borderBottom: `1px solid #1a1a1a`,
                  background: isSelected ? '#1a1a2a' : 'transparent',
                  cursor: 'pointer',
                  transition: 'background 0.1s',
                }}
                onMouseEnter={(e) => {
                  if (!isSelected) {
                    (e.currentTarget as HTMLTableRowElement).style.background = '#1a1a1a';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isSelected) {
                    (e.currentTarget as HTMLTableRowElement).style.background = 'transparent';
                  }
                }}
              >
                <td style={{ padding: '12px 16px', whiteSpace: 'nowrap' }}>
                  <span style={{
                    fontFamily: 'monospace',
                    fontSize: '12px',
                    color: '#aaa',
                  }}>
                    {booking.invoice_number ?? formatShortId(booking.id)}
                  </span>
                </td>

                <td style={{ padding: '12px 16px' }}>
                  <div style={{ color: COLORS.text, fontWeight: '500' }}>
                    {booking.user_name}
                  </div>
                  <div style={{ fontSize: '11px', color: COLORS.textFaint, marginTop: '2px' }}>
                    {booking.user_phone}
                  </div>
                </td>

                <td style={{ padding: '12px 16px' }}>
                  <div style={{ color: COLORS.text }}>
                    {booking.station_name}
                  </div>
                </td>

                <td style={{ padding: '12px 16px' }}>
                  <span style={{ color: COLORS.textMuted }}>
                    {booking.locker_number}
                  </span>
                </td>

                <td style={{ padding: '12px 16px' }}>
                  <BookingStatusBadge status={booking.status} />
                </td>

                <td style={{ padding: '12px 16px', whiteSpace: 'nowrap' }}>
                  <span style={{ color: COLORS.textMuted, fontSize: '12px' }}>
                    {formatDate(booking.scheduled_start)}
                  </span>
                </td>

                <td style={{ padding: '12px 16px' }}>
                  <span style={{ color: COLORS.textMuted }}>
                    {booking.duration_minutes}m
                  </span>
                </td>

                <td style={{ padding: '12px 16px', whiteSpace: 'nowrap' }}>
                  <span style={{ color: COLORS.text, fontWeight: '500' }}>
                    {formatRupees(booking.final_amount_paise)}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
