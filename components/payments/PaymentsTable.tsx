'use client';

import StatusBadge from '@/components/shared/StatusBadge';
import EmptyState from '@/components/shared/EmptyState';
import { CreditCard } from 'lucide-react';

interface Payment {
  id: string;
  booking_id: string;
  amount_paise: number;
  status: string;
  payment_method: string;
  gateway_order_id: string | null;
  gateway_payment_id: string | null;
  created_at: string;
}

interface PaymentsTableProps {
  payments: Payment[];
}

function formatRupees(paise: number): string {
  return '₹' + (paise / 100).toLocaleString('en-IN', {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  });
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true,
  });
}

const STATUS_MAP: Record<string, 'active' | 'completed' | 'cancelled' | 'pending'> = {
  captured: 'completed',
  pending: 'pending',
  failed: 'cancelled',
  refunded: 'cancelled',
};

export default function PaymentsTable({ payments }: PaymentsTableProps) {
  if (payments.length === 0) {
    return (
      <EmptyState
        title="No payments found"
        description="Razorpay payment records will appear here. Wallet-only payments are not shown."
        icon={<CreditCard size={32} />}
      />
    );
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid #222' }}>
            {['Date', 'Booking ID', 'Amount', 'Method', 'Gateway Ref', 'Status'].map((h) => (
              <th key={h} style={{
                padding: '10px 12px', textAlign: 'left',
                color: '#666', fontWeight: '500', whiteSpace: 'nowrap',
              }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {payments.map((p) => (
            <tr key={p.id} style={{ borderBottom: '1px solid #1a1a1a' }}>
              <td style={{ padding: '12px', color: '#aaa', whiteSpace: 'nowrap' }}>
                {formatDate(p.created_at)}
              </td>
              <td style={{ padding: '12px', color: '#aaa', fontFamily: 'monospace', fontSize: '11px' }}>
                {p.booking_id.slice(0, 8)}...
              </td>
              <td style={{ padding: '12px', color: '#ffffff', fontWeight: '500' }}>
                {formatRupees(p.amount_paise)}
              </td>
              <td style={{ padding: '12px', color: '#aaa' }}>
                {p.payment_method}
              </td>
              <td style={{ padding: '12px', color: '#555', fontFamily: 'monospace', fontSize: '11px' }}>
                {p.gateway_payment_id ?? '—'}
              </td>
              <td style={{ padding: '12px' }}>
                <StatusBadge
                  status={STATUS_MAP[p.status] ?? 'inactive'}
                  label={p.status}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
