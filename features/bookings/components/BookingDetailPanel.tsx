// ─── BookingDetailPanel ───────────────────────────────────────────────────────
// Slide-in panel showing full detail for a single booking.
// Uses useBookingDetail hook for data and actions.

'use client';

import { useState } from 'react';
import { useBookingDetail } from '../hooks/useBookingDetail';
import { BookingTimeline } from './BookingTimeline';
import { BookingStatusBadge } from './BookingStatusBadge';
import { BookingOverrideActions } from './BookingOverrideActions';
import { formatDate, formatRupees, formatDuration } from '@/utils/formatters';
import { COLORS, CANCELLABLE_BOOKING_STATUSES } from '@/utils/constants';
import type { BookingStatus } from '@/utils/constants';

interface BookingDetailPanelProps {
  bookingId: string;
  onClose: () => void;
  onActionSuccess: () => void;
}

export function BookingDetailPanel({
  bookingId,
  onClose,
  onActionSuccess,
}: BookingDetailPanelProps) {
  const {
    detail, loading, error,
    actionLoading, actionError,
    cancel, forceComplete, forceUnlock,
    clearActionError,
  } = useBookingDetail(bookingId);

  const [showCancelForm, setShowCancelForm] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  const canCancel = detail?.booking &&
    CANCELLABLE_BOOKING_STATUSES.includes(detail.booking.status as BookingStatus);

  async function handleCancel() {
    if (!cancelReason.trim()) return;
    const success = await cancel({ reason: cancelReason.trim() });
    if (success) {
      onActionSuccess();
      onClose();
    }
  }

  function handleClose() {
    setShowCancelForm(false);
    setCancelReason('');
    clearActionError();
    onClose();
  }

  return (
    <>
      {/* Backdrop */}
      <div onClick={handleClose} style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
        zIndex: 40, backdropFilter: 'blur(2px)',
      }} />

      {/* Panel */}
      <div style={{
        position: 'fixed', top: 0, right: 0, bottom: 0, width: '480px',
        background: '#111', borderLeft: `1px solid ${COLORS.border}`,
        zIndex: 50, overflowY: 'auto', display: 'flex', flexDirection: 'column',
      }}>
        {/* Header */}
        <div style={{
          padding: '20px 24px', borderBottom: '1px solid #1a1a1a',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          position: 'sticky', top: 0, background: '#111', zIndex: 1,
        }}>
          <div>
            <div style={{ fontSize: '13px', color: COLORS.textFaint, marginBottom: '4px' }}>Booking Detail</div>
            <div style={{ fontFamily: 'monospace', fontSize: '14px', color: '#aaa' }}>
              {detail?.booking.invoice_number ?? '—'}
            </div>
          </div>
          <button onClick={handleClose} style={{
            background: 'none', border: `1px solid ${COLORS.border}`,
            color: COLORS.textMuted, borderRadius: '6px',
            padding: '6px 12px', cursor: 'pointer', fontSize: '13px',
          }}>Close</button>
        </div>

        {/* Body */}
        <div style={{ padding: '24px', flex: 1 }}>
          {loading && (
            <div style={{ color: COLORS.textFaint, fontSize: '13px', paddingTop: '32px', textAlign: 'center' }}>Loading…</div>
          )}
          {error && (
            <div style={{ background: COLORS.dangerBg, border: `1px solid ${COLORS.dangerBorder}`, color: COLORS.dangerText, borderRadius: '8px', padding: '12px 16px', fontSize: '13px' }}>{error}</div>
          )}

          {detail && (
            <>
              {/* Status + amount */}
              <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: '8px', padding: '16px', marginBottom: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <BookingStatusBadge status={detail.booking.status} />
                  <div style={{ fontSize: '20px', fontWeight: '600', color: COLORS.text }}>
                    {formatRupees(detail.booking.final_amount_paise)}
                  </div>
                </div>
                {detail.booking.discount_paise > 0 && (
                  <div style={{ fontSize: '12px', color: COLORS.success, marginBottom: '8px' }}>
                    Discount applied: -{formatRupees(detail.booking.discount_paise)}
                  </div>
                )}
                {detail.booking.wallet_amount_paise > 0 && (
                  <div style={{ fontSize: '12px', color: COLORS.textMuted }}>
                    Paid via wallet: {formatRupees(detail.booking.wallet_amount_paise)}
                  </div>
                )}
              </div>

              {/* Info rows */}
              {([
                ['User',     detail.booking.user_name],
                ['Phone',    detail.booking.user_phone],
                ['Station',  detail.booking.station_name],
                ['Locker',   `${detail.booking.locker_number}${detail.booking.physical_position ? ` — ${detail.booking.physical_position}` : ''}`],
                ['Start',    formatDate(detail.booking.scheduled_start)],
                ['End',      formatDate(detail.booking.scheduled_end)],
                ['Duration', formatDuration(detail.booking.duration_minutes)],
              ] as [string, string][]).map(([label, value]) => (
                <div key={label} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
                  padding: '8px 0', borderBottom: '1px solid #1a1a1a',
                }}>
                  <span style={{ fontSize: '12px', color: COLORS.textFaint }}>{label}</span>
                  <span style={{ fontSize: '13px', color: '#ccc', textAlign: 'right', maxWidth: '280px' }}>{value}</span>
                </div>
              ))}

              {/* Cancellation reason */}
              {detail.booking.cancellation_reason && (
                <div style={{ marginTop: '16px', background: '#1a0a0a', border: '1px solid #3a1a1a', borderRadius: '8px', padding: '12px 16px' }}>
                  <div style={{ fontSize: '11px', color: COLORS.textFaint, marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Cancellation</div>
                  <div style={{ fontSize: '13px', color: COLORS.dangerText }}>{detail.booking.cancellation_reason}</div>
                  {detail.booking.cancelled_by && (
                    <div style={{ fontSize: '11px', color: COLORS.textFaint, marginTop: '4px' }}>Cancelled by: {detail.booking.cancelled_by}</div>
                  )}
                </div>
              )}

              {/* Timeline */}
              <BookingTimeline events={detail.events} />

              {/* Cancel action */}
              {canCancel && (
                <div style={{ marginTop: '28px', paddingTop: '20px', borderTop: '1px solid #1a1a1a' }}>
                  {!showCancelForm ? (
                    <button
                      onClick={() => setShowCancelForm(true)}
                      style={{
                        width: '100%', padding: '10px', borderRadius: '8px',
                        background: '#1a0808', border: '1px solid #4a1a1a',
                        color: COLORS.dangerText, fontSize: '13px', cursor: 'pointer',
                      }}
                    >
                      Cancel Booking
                    </button>
                  ) : (
                    <div>
                      <div style={{ fontSize: '12px', color: COLORS.textMuted, marginBottom: '8px' }}>Reason for cancellation</div>
                      <textarea
                        value={cancelReason}
                        onChange={(e) => setCancelReason(e.target.value)}
                        placeholder="Enter reason…"
                        rows={3}
                        style={{
                          width: '100%', background: COLORS.bg, border: `1px solid ${COLORS.border}`,
                          borderRadius: '6px', color: COLORS.text, fontSize: '13px',
                          padding: '10px', resize: 'vertical', boxSizing: 'border-box',
                          outline: 'none', fontFamily: 'inherit',
                        }}
                      />
                      {actionError && (
                        <div style={{ fontSize: '12px', color: COLORS.dangerText, marginTop: '6px' }}>{actionError}</div>
                      )}
                      <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                        <button
                          onClick={() => { setShowCancelForm(false); setCancelReason(''); clearActionError(); }}
                          style={{ flex: 1, padding: '9px', borderRadius: '6px', background: 'none', border: `1px solid ${COLORS.border}`, color: COLORS.textMuted, fontSize: '13px', cursor: 'pointer' }}
                        >
                          Back
                        </button>
                        <button
                          onClick={() => void handleCancel()}
                          disabled={actionLoading || !cancelReason.trim()}
                          style={{
                            flex: 2, padding: '9px', borderRadius: '6px',
                            background: actionLoading ? '#1a0808' : '#3a0808',
                            border: '1px solid #5a1a1a',
                            color: actionLoading ? COLORS.textMuted : COLORS.dangerText,
                            fontSize: '13px', cursor: actionLoading ? 'not-allowed' : 'pointer',
                          }}
                        >
                          {actionLoading ? 'Cancelling…' : 'Confirm Cancel'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Override actions */}
              {detail.booking && (
                <BookingOverrideActions
                  bookingId={bookingId}
                  bookingStatus={detail.booking.status}
                  lockerId={detail.booking.locker_id}
                  stationId={detail.booking.station_id}
                  actionLoading={actionLoading}
                  actionError={actionError}
                  onForceComplete={forceComplete}
                  onForceUnlock={forceUnlock}
                  onActionSuccess={onActionSuccess}
                  clearActionError={clearActionError}
                />
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}
