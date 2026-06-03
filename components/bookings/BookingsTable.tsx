'use client';

import StatusBadge from '@/components/shared/StatusBadge';

interface Booking {
  id: string;
  invoice_number: string;
  status: string;
  scheduled_start: string;
  scheduled_end: string;
  duration_minutes: number;
  final_amount_paise: number;
  user_name: string;
  user_phone: string;
  station_name: string;
  locker_number: string;
  cancellation_reason: string | null;
  cancelled_by: string | null;
}

interface BookingsTableProps {
  bookings: Booking[];
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true,
  });
}

function formatRupees(paise: number): string {
  return '₹' + (paise / 100).toLocaleString('en-IN', {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  });
}

const STATUS_MAP: Record<string, 'active' | 'completed' | 'cancelled' | 'pending'> = {
  confirmed: 'active',
  active: 'active',
  completed: 'completed',
  cancelled: 'cancelled',
  pending: 'pending',
};

export default function BookingsTable({ bookings }: BookingsTableProps) {
  if (bookings.length === 0) {
    return <div style={{ color: '#555', fontSize: '14px', padding: '32px 0' }}>No bookings found.</div>;
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid #222' }}>
            {['Invoice', 'User', 'Station / Locker', 'Start', 'Duration', 'Amount', 'Status'].map((h) => (
              <th key={h} style={{
                padding: '10px 12px', textAlign: 'left',
                color: '#666', fontWeight: '500', whiteSpace: 'nowrap',
              }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {bookings.map((b) => (
            <tr key={b.id} style={{ borderBottom: '1px solid #1a1a1a' }}>
              <td style={{ padding: '12px', color: '#aaa', fontFamily: 'monospace', fontSize: '12px' }}>
                {b.invoice_number}
              </td>
              <td style={{ padding: '12px' }}>
                <div style={{ color: '#ffffff', fontWeight: '500' }}>{b.user_name}</div>
                <div style={{ fontSize: '11px', color: '#555', marginTop: '2px' }}>{b.user_phone}</div>
              </td>
              <td style={{ padding: '12px' }}>
                <div style={{ color: '#aaa' }}>{b.station_name}</div>
                <div style={{ fontSize: '11px', color: '#555', marginTop: '2px' }}>Locker {b.locker_number}</div>
              </td>
              <td style={{ padding: '12px', color: '#aaa', whiteSpace: 'nowrap' }}>
                {formatDate(b.scheduled_start)}
              </td>
              <td style={{ padding: '12px', color: '#aaa' }}>
                {b.duration_minutes} min
              </td>
              <td style={{ padding: '12px', color: '#aaa' }}>
                {formatRupees(b.final_amount_paise)}
              </td>
              <td style={{ padding: '12px' }}>
                <div>
                  <StatusBadge
                    status={STATUS_MAP[b.status] ?? 'inactive'}
                    label={b.status}
                  />
                </div>
                {b.cancellation_reason && (
                  <div style={{ fontSize: '11px', color: '#555', marginTop: '4px' }}>
                    {b.cancelled_by}: {b.cancellation_reason}
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
