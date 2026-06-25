'use client';

import { useRefunds } from '../hooks/useRefunds';
import { RefundStatusBadge } from './RefundStatusBadge';
import { Card, CardContent } from '@/components/ui/card';
import PageHeader from '@/components/layout/PageHeader';
import { formatDate, formatRupees, formatShortId } from '@/utils/formatters';
import { COLORS, REFUND_STATUSES } from '@/utils/constants';
import type { RefundFilters } from '../types/refund.types';

export function RefundsView() {
  const {
    refunds, total, summary, loading, error,
    filters, pagination, activeTab, setActiveTab,
    retryingId, retry,
  } = useRefunds();

  return (
    <div style={{ padding: '32px', maxWidth: '1300px' }}>
      <PageHeader
        title="Refunds"
        description={total > 0 ? `${total} refund${total !== 1 ? 's' : ''} total` : 'All refund transactions'}
      />

      {/* Summary cards */}
      {summary && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '24px' }}>
          {(['pending', 'processed', 'failed'] as const).map((s) => {
            const data = summary.summary[s];
            const colors = {
              pending:   { color: COLORS.warning, bg: '#141000', border: '#3a2800' },
              processed: { color: COLORS.success, bg: '#0a1a0a', border: '#1a4a1a' },
              failed:    { color: COLORS.dangerText, bg: COLORS.dangerBg, border: COLORS.dangerBorder },
            }[s];
            return (
              <div key={s} style={{ background: colors.bg, border: `1px solid ${colors.border}`, borderRadius: '10px', padding: '16px 20px' }}>
                <div style={{ fontSize: '11px', color: COLORS.textFaint, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>{s}</div>
                <div style={{ fontSize: '24px', fontWeight: '700', color: colors.color, marginBottom: '4px' }}>
                  {data?.count ?? 0}
                </div>
                <div style={{ fontSize: '12px', color: COLORS.textMuted }}>
                  {data ? formatRupees(data.total_paise) : '₹0'} total
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '4px', marginBottom: '20px', background: '#0d0d0d', border: '1px solid #1e1e1e', borderRadius: '8px', padding: '4px', width: 'fit-content' }}>
        {(['list', 'reconciliation'] as const).map((tab) => (
          <button key={tab} onClick={() => setActiveTab(tab)} style={{
            padding: '7px 20px', borderRadius: '6px', fontSize: '13px', fontWeight: '500',
            cursor: 'pointer', border: 'none',
            background: activeTab === tab ? '#1e1e1e' : 'transparent',
            color: activeTab === tab ? COLORS.text : COLORS.textFaint,
            textTransform: 'capitalize',
          }}>{tab}</button>
        ))}
      </div>

      {activeTab === 'list' && (
        <>
          {/* Filters */}
          <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-end', flexWrap: 'wrap', marginBottom: '20px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label style={{ fontSize: '11px', color: COLORS.textFaint, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Status</label>
              <select value={filters.pending.status} onChange={(e) => filters.setPending('status' as keyof RefundFilters, e.target.value)}
                style={{ background: COLORS.card, border: `1px solid ${COLORS.borderLight}`, borderRadius: '6px', color: filters.pending.status ? COLORS.text : COLORS.textFaint, fontSize: '13px', padding: '7px 10px', outline: 'none', cursor: 'pointer' }}>
                <option value="">All statuses</option>
                {REFUND_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label style={{ fontSize: '11px', color: COLORS.textFaint, textTransform: 'uppercase', letterSpacing: '0.05em' }}>From</label>
              <input type="date" value={filters.pending.fromDate} onChange={(e) => filters.setPending('fromDate' as keyof RefundFilters, e.target.value)}
                style={{ background: COLORS.card, border: `1px solid ${COLORS.borderLight}`, borderRadius: '6px', color: filters.pending.fromDate ? COLORS.text : COLORS.textFaint, fontSize: '13px', padding: '7px 10px', outline: 'none', colorScheme: 'dark' }} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label style={{ fontSize: '11px', color: COLORS.textFaint, textTransform: 'uppercase', letterSpacing: '0.05em' }}>To</label>
              <input type="date" value={filters.pending.toDate} onChange={(e) => filters.setPending('toDate' as keyof RefundFilters, e.target.value)}
                style={{ background: COLORS.card, border: `1px solid ${COLORS.borderLight}`, borderRadius: '6px', color: filters.pending.toDate ? COLORS.text : COLORS.textFaint, fontSize: '13px', padding: '7px 10px', outline: 'none', colorScheme: 'dark' }} />
            </div>
            <button onClick={filters.apply} style={{ background: COLORS.accent, border: 'none', borderRadius: '6px', color: COLORS.text, fontSize: '13px', padding: '8px 16px', cursor: 'pointer', fontWeight: '500' }}>Apply</button>
            {filters.hasActive && <button onClick={filters.clear} style={{ background: 'none', border: `1px solid ${COLORS.border}`, borderRadius: '6px', color: COLORS.textMuted, fontSize: '13px', padding: '8px 12px', cursor: 'pointer' }}>Clear</button>}
          </div>

          {error && <div style={{ background: COLORS.dangerBg, border: `1px solid ${COLORS.dangerBorder}`, color: COLORS.dangerText, borderRadius: '8px', padding: '12px 16px', fontSize: '13px', marginBottom: '16px' }}>{error}</div>}

          <Card style={{ background: COLORS.card, border: `1px solid ${COLORS.border}` }}>
            <CardContent style={{ padding: '0' }}>
              {loading ? (
                <div style={{ padding: '48px', textAlign: 'center', color: '#444', fontSize: '13px' }}>Loading refunds…</div>
              ) : refunds.length === 0 ? (
                <div style={{ padding: '48px', textAlign: 'center', color: COLORS.textFaint, fontSize: '13px' }}>No refunds found.</div>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                    <thead>
                      <tr style={{ borderBottom: `1px solid ${COLORS.border}` }}>
                        {['Date', 'User', 'Invoice', 'Amount', 'Reason', 'Initiated By', 'Razorpay ID', 'Status', ''].map((h) => (
                          <th key={h} style={{ padding: '10px 16px', textAlign: 'left', color: COLORS.textFaint, fontWeight: '500', whiteSpace: 'nowrap', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {refunds.map((r) => (
                        <tr key={r.id} style={{ borderBottom: '1px solid #1a1a1a' }}>
                          <td style={{ padding: '12px 16px', color: COLORS.textFaint, whiteSpace: 'nowrap', fontSize: '12px' }}>{formatDate(r.created_at)}</td>
                          <td style={{ padding: '12px 16px' }}>
                            <div style={{ color: COLORS.text, fontWeight: '500' }}>{r.user_name ?? '—'}</div>
                            {r.user_phone && <div style={{ fontSize: '11px', color: COLORS.textFaint, marginTop: '2px' }}>{r.user_phone}</div>}
                          </td>
                          <td style={{ padding: '12px 16px', color: '#666', fontFamily: 'monospace', fontSize: '12px' }}>{r.invoice_number ?? '—'}</td>
                          <td style={{ padding: '12px 16px', color: COLORS.text, fontWeight: '500' }}>{formatRupees(r.amount_paise)}</td>
                          <td style={{ padding: '12px 16px', color: '#aaa', fontSize: '12px', maxWidth: '200px' }}>
                            <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.reason}</div>
                          </td>
                          <td style={{ padding: '12px 16px', color: COLORS.textFaint, fontSize: '12px' }}>{r.initiated_by}</td>
                          <td style={{ padding: '12px 16px', color: COLORS.textFaint, fontFamily: 'monospace', fontSize: '11px' }}>
                            {r.razorpay_refund_id ? `${r.razorpay_refund_id.slice(0, 12)}…` : '—'}
                          </td>
                          <td style={{ padding: '12px 16px' }}>
                            <RefundStatusBadge status={r.status} />
                            {r.processed_at && <div style={{ fontSize: '11px', color: COLORS.textFaint, marginTop: '3px' }}>{formatDate(r.processed_at)}</div>}
                          </td>
                          <td style={{ padding: '12px 16px' }}>
                            {r.status === 'failed' && (
                              <button
                                onClick={() => void retry(r.id)}
                                disabled={retryingId === r.id}
                                style={{
                                  background: 'none', border: `1px solid #1a4a1a`, borderRadius: '5px',
                                  color: retryingId === r.id ? '#444' : COLORS.success,
                                  fontSize: '11px', padding: '4px 10px',
                                  cursor: retryingId === r.id ? 'not-allowed' : 'pointer',
                                }}
                              >
                                {retryingId === r.id ? '…' : 'Retry'}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          {total > pagination.pageSize && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '16px', padding: '0 4px' }}>
              <div style={{ fontSize: '12px', color: COLORS.textFaint }}>{pagination.from}–{pagination.to} of {total} refunds</div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button onClick={pagination.goPrev} disabled={!pagination.canPrev} style={{ background: COLORS.card, border: `1px solid ${COLORS.borderLight}`, borderRadius: '6px', color: pagination.canPrev ? '#aaa' : COLORS.border, fontSize: '13px', padding: '6px 14px', cursor: pagination.canPrev ? 'pointer' : 'not-allowed' }}>← Prev</button>
                <span style={{ fontSize: '12px', color: COLORS.textFaint, padding: '6px 4px', lineHeight: '1.8' }}>{pagination.page + 1} / {pagination.totalPages}</span>
                <button onClick={pagination.goNext} disabled={!pagination.canNext} style={{ background: COLORS.card, border: `1px solid ${COLORS.borderLight}`, borderRadius: '6px', color: pagination.canNext ? '#aaa' : COLORS.border, fontSize: '13px', padding: '6px 14px', cursor: pagination.canNext ? 'pointer' : 'not-allowed' }}>Next →</button>
              </div>
            </div>
          )}
        </>
      )}

      {activeTab === 'reconciliation' && (
        <div>
          <div style={{ fontSize: '13px', color: COLORS.textMuted, marginBottom: '20px', lineHeight: '1.6' }}>
            Failed refunds that need attention. These refunds were initiated but Razorpay did not process them.
            Use the Retry button to re-queue them for processing.
          </div>
          {!summary?.failed_refunds?.length ? (
            <div style={{ padding: '48px', textAlign: 'center', color: COLORS.success, fontSize: '14px', fontWeight: '500' }}>
              ✓ No failed refunds — all refunds are reconciled
            </div>
          ) : (
            <Card style={{ background: COLORS.card, border: `1px solid ${COLORS.dangerBorder}` }}>
              <CardContent style={{ padding: '0' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                  <thead>
                    <tr style={{ borderBottom: `1px solid ${COLORS.border}` }}>
                      {['Date', 'User', 'Invoice', 'Amount', 'Razorpay Payment', 'Reason', ''].map((h) => (
                        <th key={h} style={{ padding: '10px 16px', textAlign: 'left', color: COLORS.textFaint, fontWeight: '500', whiteSpace: 'nowrap', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {summary.failed_refunds.map((r) => (
                      <tr key={r.id} style={{ borderBottom: '1px solid #1a1a1a', background: '#1a0808' }}>
                        <td style={{ padding: '12px 16px', color: COLORS.textFaint, fontSize: '12px', whiteSpace: 'nowrap' }}>{formatDate(r.created_at)}</td>
                        <td style={{ padding: '12px 16px', color: COLORS.text }}>{r.user_name ?? '—'}</td>
                        <td style={{ padding: '12px 16px', color: '#666', fontFamily: 'monospace', fontSize: '12px' }}>{r.invoice_number ?? '—'}</td>
                        <td style={{ padding: '12px 16px', color: COLORS.dangerText, fontWeight: '600' }}>{formatRupees(r.amount_paise)}</td>
                        <td style={{ padding: '12px 16px', color: COLORS.textFaint, fontFamily: 'monospace', fontSize: '11px' }}>
                          {r.razorpay_payment_id ? `${r.razorpay_payment_id.slice(0, 14)}…` : '—'}
                        </td>
                        <td style={{ padding: '12px 16px', color: '#aaa', fontSize: '12px', maxWidth: '200px' }}>
                          <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.reason}</div>
                        </td>
                        <td style={{ padding: '12px 16px' }}>
                          <button
                            onClick={() => void retry(r.id)}
                            disabled={retryingId === r.id}
                            style={{
                              background: '#0a2a0a', border: '1px solid #1a4a1a', borderRadius: '5px',
                              color: retryingId === r.id ? '#444' : COLORS.success,
                              fontSize: '11px', padding: '5px 12px', cursor: retryingId === r.id ? 'not-allowed' : 'pointer',
                              fontWeight: '600',
                            }}
                          >
                            {retryingId === r.id ? 'Retrying…' : 'Retry Refund'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
