'use client';

import { useState } from 'react';
import { usePayments } from '../hooks/usePayments';
import { PaymentDetailPanel } from './PaymentDetailPanel';
import StatusBadge from '@/components/shared/StatusBadge';
import { Card, CardContent } from '@/components/ui/card';
import PageHeader from '@/components/layout/PageHeader';
import { formatDate, formatRupees } from '@/utils/formatters';
import { COLORS, PAYMENT_STATUSES } from '@/utils/constants';
import type { PaymentFilters } from '../types/payment.types';

const PAYMENT_STATUS_MAP: Record<string, 'active' | 'completed' | 'cancelled' | 'pending' | 'inactive' | 'warning'> = {
  captured: 'completed', created: 'pending', failed: 'cancelled', refunded: 'warning',
};

export function PaymentsView() {
  const { payments, total, loading, error, filters, pagination } = usePayments();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  return (
    <div style={{ padding: '32px', maxWidth: '1200px' }}>
      <PageHeader title="Payments" description={total > 0 ? `${total} payment${total !== 1 ? 's' : ''} total` : 'All Razorpay payment transactions'} />

      <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-end', flexWrap: 'wrap', marginBottom: '20px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label style={{ fontSize: '11px', color: COLORS.textFaint, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Status</label>
          <select value={filters.pending.status} onChange={(e) => filters.setPending('status' as keyof PaymentFilters, e.target.value)}
            style={{ background: COLORS.card, border: `1px solid ${COLORS.borderLight}`, borderRadius: '6px', color: filters.pending.status ? COLORS.text : COLORS.textFaint, fontSize: '13px', padding: '7px 10px', outline: 'none', cursor: 'pointer' }}>
            <option value="">All statuses</option>
            {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label style={{ fontSize: '11px', color: COLORS.textFaint, textTransform: 'uppercase', letterSpacing: '0.05em' }}>From</label>
          <input type="date" value={filters.pending.fromDate} onChange={(e) => filters.setPending('fromDate' as keyof PaymentFilters, e.target.value)}
            style={{ background: COLORS.card, border: `1px solid ${COLORS.borderLight}`, borderRadius: '6px', color: filters.pending.fromDate ? COLORS.text : COLORS.textFaint, fontSize: '13px', padding: '7px 10px', outline: 'none', colorScheme: 'dark' }} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label style={{ fontSize: '11px', color: COLORS.textFaint, textTransform: 'uppercase', letterSpacing: '0.05em' }}>To</label>
          <input type="date" value={filters.pending.toDate} onChange={(e) => filters.setPending('toDate' as keyof PaymentFilters, e.target.value)}
            style={{ background: COLORS.card, border: `1px solid ${COLORS.borderLight}`, borderRadius: '6px', color: filters.pending.toDate ? COLORS.text : COLORS.textFaint, fontSize: '13px', padding: '7px 10px', outline: 'none', colorScheme: 'dark' }} />
        </div>
        <button onClick={filters.apply} style={{ background: COLORS.accent, border: 'none', borderRadius: '6px', color: COLORS.text, fontSize: '13px', padding: '8px 16px', cursor: 'pointer', fontWeight: '500' }}>Apply</button>
        {filters.hasActive && <button onClick={filters.clear} style={{ background: 'none', border: `1px solid ${COLORS.border}`, borderRadius: '6px', color: COLORS.textMuted, fontSize: '13px', padding: '8px 12px', cursor: 'pointer' }}>Clear</button>}
      </div>

      {error && <div style={{ background: COLORS.dangerBg, border: `1px solid ${COLORS.dangerBorder}`, color: COLORS.dangerText, borderRadius: '8px', padding: '12px 16px', fontSize: '13px', marginBottom: '16px' }}>{error}</div>}

      <Card style={{ background: COLORS.card, border: `1px solid ${COLORS.border}` }}>
        <CardContent style={{ padding: '0' }}>
          {loading ? (
            <div style={{ padding: '48px', textAlign: 'center', color: '#444', fontSize: '13px' }}>Loading payments…</div>
          ) : payments.length === 0 ? (
            <div style={{ padding: '48px', textAlign: 'center', color: COLORS.textFaint, fontSize: '13px' }}>No payments found.</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr style={{ borderBottom: `1px solid ${COLORS.border}` }}>
                    {['Date', 'User', 'Invoice', 'Amount', 'Method', 'Gateway Ref', 'Status'].map((h) => (
                      <th key={h} style={{ padding: '10px 16px', textAlign: 'left', color: COLORS.textFaint, fontWeight: '500', whiteSpace: 'nowrap', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => {
                    const isSelected = p.id === selectedId;
                    return (
                      <tr key={p.id} onClick={() => setSelectedId(p.id === selectedId ? null : p.id)}
                        style={{ borderBottom: '1px solid #1a1a1a', cursor: 'pointer', background: isSelected ? '#1e1e1e' : 'transparent', transition: 'background 0.1s' }}
                        onMouseEnter={(e) => { if (!isSelected) (e.currentTarget as HTMLTableRowElement).style.background = COLORS.card; }}
                        onMouseLeave={(e) => { if (!isSelected) (e.currentTarget as HTMLTableRowElement).style.background = 'transparent'; }}>
                        <td style={{ padding: '12px 16px', color: '#aaa', whiteSpace: 'nowrap' }}>{formatDate(p.created_at)}</td>
                        <td style={{ padding: '12px 16px' }}>
                          <div style={{ color: COLORS.text, fontWeight: '500' }}>{p.user_name ?? '—'}</div>
                          {p.user_phone && <div style={{ fontSize: '11px', color: COLORS.textFaint, marginTop: '2px' }}>{p.user_phone}</div>}
                        </td>
                        <td style={{ padding: '12px 16px', color: '#666', fontFamily: 'monospace', fontSize: '12px' }}>{p.invoice_number ?? '—'}</td>
                        <td style={{ padding: '12px 16px', color: COLORS.text, fontWeight: '500' }}>{formatRupees(p.amount_paise)}</td>
                        <td style={{ padding: '12px 16px', color: '#aaa' }}>{p.payment_method ?? '—'}</td>
                        <td style={{ padding: '12px 16px', color: COLORS.textFaint, fontFamily: 'monospace', fontSize: '11px' }}>{p.razorpay_payment_id ? `${p.razorpay_payment_id.slice(0, 12)}…` : '—'}</td>
                        <td style={{ padding: '12px 16px' }}>
                          <StatusBadge status={PAYMENT_STATUS_MAP[p.status] ?? 'inactive'} label={p.status} />
                          {p.failure_reason && <div style={{ fontSize: '11px', color: COLORS.dangerText, marginTop: '4px', maxWidth: '150px' }}>{p.failure_reason.slice(0, 40)}</div>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {total > pagination.pageSize && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '16px', padding: '0 4px' }}>
          <div style={{ fontSize: '12px', color: COLORS.textFaint }}>{pagination.from}–{pagination.to} of {total} payments</div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button onClick={pagination.goPrev} disabled={!pagination.canPrev} style={{ background: COLORS.card, border: `1px solid ${COLORS.borderLight}`, borderRadius: '6px', color: pagination.canPrev ? '#aaa' : COLORS.border, fontSize: '13px', padding: '6px 14px', cursor: pagination.canPrev ? 'pointer' : 'not-allowed' }}>← Prev</button>
            <span style={{ fontSize: '12px', color: COLORS.textFaint, padding: '6px 4px', lineHeight: '1.8' }}>{pagination.page + 1} / {pagination.totalPages}</span>
            <button onClick={pagination.goNext} disabled={!pagination.canNext} style={{ background: COLORS.card, border: `1px solid ${COLORS.borderLight}`, borderRadius: '6px', color: pagination.canNext ? '#aaa' : COLORS.border, fontSize: '13px', padding: '6px 14px', cursor: pagination.canNext ? 'pointer' : 'not-allowed' }}>Next →</button>
          </div>
        </div>
      )}

      {selectedId && <PaymentDetailPanel paymentId={selectedId} onClose={() => setSelectedId(null)} />}
    </div>
  );
}
