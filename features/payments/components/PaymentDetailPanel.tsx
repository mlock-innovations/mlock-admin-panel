'use client';

import { usePaymentDetail } from '../hooks/usePaymentDetail';
import StatusBadge from '@/components/shared/StatusBadge';
import { formatDate, formatRupees } from '@/utils/formatters';
import { COLORS, PAYMENT_STATUSES } from '@/utils/constants';

const PAYMENT_STATUS_MAP: Record<string, 'active' | 'completed' | 'cancelled' | 'pending' | 'inactive' | 'warning'> = {
  captured: 'completed', created: 'pending', failed: 'cancelled', refunded: 'warning',
};

interface PaymentDetailPanelProps {
  paymentId: string;
  onClose: () => void;
}

export function PaymentDetailPanel({ paymentId, onClose }: PaymentDetailPanelProps) {
  const { detail, loading, error } = usePaymentDetail(paymentId);
  const p = detail?.payment;

  return (
    <>
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 40, backdropFilter: 'blur(2px)' }} />
      <div style={{ position: 'fixed', top: 0, right: 0, bottom: 0, width: '480px', background: '#111', borderLeft: `1px solid ${COLORS.border}`, zIndex: 50, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid #1a1a1a', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, background: '#111', zIndex: 1 }}>
          <div>
            <div style={{ fontSize: '13px', color: COLORS.textFaint, marginBottom: '4px' }}>Payment Detail</div>
            <div style={{ fontSize: '15px', fontWeight: '600', color: COLORS.text }}>{p ? formatRupees(p.amount_paise) : '—'}</div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: `1px solid ${COLORS.border}`, color: COLORS.textMuted, borderRadius: '6px', padding: '6px 12px', cursor: 'pointer', fontSize: '13px' }}>Close</button>
        </div>

        <div style={{ padding: '24px', flex: 1 }}>
          {loading && <div style={{ color: COLORS.textFaint, fontSize: '13px', paddingTop: '32px', textAlign: 'center' }}>Loading…</div>}
          {error && <div style={{ background: COLORS.dangerBg, border: `1px solid ${COLORS.dangerBorder}`, color: COLORS.dangerText, borderRadius: '8px', padding: '12px 16px', fontSize: '13px' }}>{error}</div>}

          {detail && p && (
            <>
              <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: '8px', padding: '16px', marginBottom: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <StatusBadge status={PAYMENT_STATUS_MAP[p.status] ?? 'inactive'} label={p.status} />
                <div style={{ fontSize: '22px', fontWeight: '700', color: COLORS.text }}>{formatRupees(p.amount_paise)}</div>
              </div>

              {([
                ['User', p.user_name ?? '—'], ['Phone', p.user_phone ?? '—'],
                ['Invoice', p.invoice_number ?? '—'], ['Method', p.payment_method ?? '—'],
                ['Created', formatDate(p.created_at)],
                ['Captured', p.captured_at ? formatDate(p.captured_at) : '—'],
                ['Booking Status', p.booking_status ?? '—'],
              ] as [string, string][]).map(([label, value]) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '8px 0', borderBottom: '1px solid #1a1a1a' }}>
                  <span style={{ fontSize: '12px', color: COLORS.textFaint, flexShrink: 0 }}>{label}</span>
                  <span style={{ fontSize: '13px', color: '#ccc', textAlign: 'right', maxWidth: '280px' }}>{value}</span>
                </div>
              ))}

              {(p.razorpay_order_id || p.razorpay_payment_id) && (
                <div style={{ marginTop: '16px' }}>
                  {p.razorpay_order_id && (
                    <div style={{ padding: '8px 0', borderBottom: '1px solid #1a1a1a', display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: '12px', color: COLORS.textFaint }}>Razorpay Order</span>
                      <span style={{ fontSize: '11px', color: '#666', fontFamily: 'monospace' }}>{p.razorpay_order_id}</span>
                    </div>
                  )}
                  {p.razorpay_payment_id && (
                    <div style={{ padding: '8px 0', borderBottom: '1px solid #1a1a1a', display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: '12px', color: COLORS.textFaint }}>Razorpay Payment</span>
                      <span style={{ fontSize: '11px', color: '#666', fontFamily: 'monospace' }}>{p.razorpay_payment_id}</span>
                    </div>
                  )}
                </div>
              )}

              {p.failure_reason && (
                <div style={{ marginTop: '16px', background: '#1a0808', border: '1px solid #3a1a1a', borderRadius: '8px', padding: '12px 16px' }}>
                  <div style={{ fontSize: '11px', color: COLORS.textFaint, marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Failure Reason</div>
                  <div style={{ fontSize: '13px', color: COLORS.dangerText }}>{p.failure_reason}</div>
                </div>
              )}

              {detail.refunds.length > 0 && (
                <div style={{ marginTop: '20px' }}>
                  <div style={{ fontSize: '11px', color: COLORS.textFaint, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '10px' }}>Refunds</div>
                  {detail.refunds.map((r) => (
                    <div key={r.id} style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: '6px', padding: '12px', marginBottom: '8px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                        <span style={{ fontSize: '13px', fontWeight: '500', color: COLORS.text }}>{formatRupees(r.amount_paise)}</span>
                        <StatusBadge status={r.status === 'processed' ? 'completed' : 'pending'} label={r.status} />
                      </div>
                      <div style={{ fontSize: '11px', color: '#666' }}>{r.reason}</div>
                      <div style={{ fontSize: '11px', color: '#444', marginTop: '4px' }}>{formatDate(r.created_at)} · {r.initiated_by}</div>
                    </div>
                  ))}
                </div>
              )}

              {p.receipt_url && (
                <div style={{ marginTop: '20px' }}>
                  <a href={p.receipt_url} target="_blank" rel="noopener noreferrer"
                    style={{ display: 'block', width: '100%', padding: '10px', background: '#0a1a2a', border: '1px solid #0a2a4a', borderRadius: '8px', color: COLORS.accent, fontSize: '13px', textAlign: 'center', textDecoration: 'none' }}>
                    View Receipt
                  </a>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}
