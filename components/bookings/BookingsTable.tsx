'use client';

import StatusBadge from '@/components/shared/StatusBadge';

export interface Booking {
  id: string;
  invoice_number: string;
  status: string;
  scheduled_start: string;
  scheduled_end: string;
  duration_minutes: number;
  amount_paise: number;
  discount_paise: number;
  final_amount_paise: number;
  wallet_amount_paise: number;
  user_name: string;
  user_phone: string;
  station_name: string;
  station_city: string;
  locker_number: string;
  cancellation_reason: string | null;
  cancelled_by: string | null;
  created_at: string;
}

interface BookingsTableProps {
  bookings: Booking[];
  selectedId?: string | null;
  onRowClick: (booking: Booking) => void;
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

const STATUS_MAP: Record<string, 'active' | 'completed' | 'cancelled' | 'pending' | 'inactive'> = {
  confirmed: 'active',
  active:    'active',
  completed: 'completed',
  cancelled: 'cancelled',
  pending:   'pending',
};

export default function BookingsTable({ bookings, selectedId, onRowClick }: BookingsTableProps) {
  if (bookings.length === 0) {
    return (
      <div style={{ color: '#555', fontSize: '14px', padding: '48px', textAlign: 'center' }}>
        No bookings found.
      </div>
    );
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid #222' }}>
            {['Invoice', 'User', 'Station / Locker', 'Start', 'Duration', 'Amount', 'Status'].map((h) => (
              <th key={h} style={{
                padding: '10px 16px', textAlign: 'left',
                color: '#555', fontWeight: '500', whiteSpace: 'nowrap',
                fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em',
              }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {bookings.map((b) => {
            const isSelected = b.id === selectedId;
            return (
              <tr
                key={b.id}
                onClick={() => onRowClick(b)}
                style={{
                  borderBottom: '1px solid #1a1a1a',
                  cursor: 'pointer',
                  background: isSelected ? '#1e1e1e' : 'transparent',
                  transition: 'background 0.1s',
                }}
                onMouseEnter={(e) => {
                  if (!isSelected) (e.currentTarget as HTMLTableRowElement).style.background = '#161616';
                }}
                onMouseLeave={(e) => {
                  if (!isSelected) (e.currentTarget as HTMLTableRowElement).style.background = 'transparent';
                }}
              >
                <td style={{ padding: '12px 16px', color: '#888', fontFamily: 'monospace', fontSize: '12px' }}>
                  {b.invoice_number}
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <div style={{ color: '#ffffff', fontWeight: '500' }}>{b.user_name}</div>
                  <div style={{ fontSize: '11px', color: '#555', marginTop: '2px' }}>{b.user_phone}</div>
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <div style={{ color: '#aaa' }}>{b.station_name}</div>
                  <div style={{ fontSize: '11px', color: '#555', marginTop: '2px' }}>Locker {b.locker_number}</div>
                </td>
                <td style={{ padding: '12px 16px', color: '#aaa', whiteSpace: 'nowrap' }}>
                  {formatDate(b.scheduled_start)}
                </td>
                <td style={{ padding: '12px 16px', color: '#aaa' }}>
                  {b.duration_minutes < 60
                    ? `${b.duration_minutes}m`
                    : `${Math.floor(b.duration_minutes / 60)}h${b.duration_minutes % 60 > 0 ? ` ${b.duration_minutes % 60}m` : ''}`}
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <div style={{ color: '#ffffff' }}>{formatRupees(b.final_amount_paise)}</div>
                  {b.discount_paise > 0 && (
                    <div style={{ fontSize: '11px', color: '#30d158', marginTop: '2px' }}>
                      -{formatRupees(b.discount_paise)} off
                    </div>
                  )}
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <StatusBadge
                    status={STATUS_MAP[b.status] ?? 'inactive'}
                    label={b.status}
                  />
                  {b.cancellation_reason && (
                    <div style={{ fontSize: '11px', color: '#555', marginTop: '4px', maxWidth: '180px' }}>
                      {b.cancellation_reason}
                    </div>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
