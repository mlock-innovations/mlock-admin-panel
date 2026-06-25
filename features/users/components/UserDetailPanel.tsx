'use client';

import { useState } from 'react';
import { useUserDetail } from '../hooks/useUserDetail';
import StatusBadge from '@/components/shared/StatusBadge';
import { formatDate, formatRupees } from '@/utils/formatters';
import { COLORS, BOOKING_STATUS_VISUAL } from '@/utils/constants';

interface UserDetailPanelProps {
  userId: string;
  onClose: () => void;
  onStatusChanged: () => void;
}

export function UserDetailPanel({ userId, onClose, onStatusChanged }: UserDetailPanelProps) {
  const { detail, loading, error, actionLoading, actionError, suspend, reactivate, clearActionError } = useUserDetail(userId);
  const [showSuspendForm, setShowSuspendForm] = useState(false);
  const [suspendReason, setSuspendReason] = useState('');

  // Credit wallet state
  const [showCreditForm, setShowCreditForm] = useState(false);
  const [creditAmount, setCreditAmount] = useState('');
  const [creditReason, setCreditReason] = useState('');
  const [creditLoading, setCreditLoading] = useState(false);
  const [creditError, setCreditError] = useState('');
  const [creditSuccess, setCreditSuccess] = useState('');

  async function handleSuspend() {
    if (!suspendReason.trim()) return;
    const success = await suspend(suspendReason.trim());
    if (success) { onStatusChanged(); setShowSuspendForm(false); setSuspendReason(''); }
  }

  async function handleReactivate() {
    const success = await reactivate();
    if (success) onStatusChanged();
  }

  async function handleCreditWallet() {
    const amountRupees = parseFloat(creditAmount);
    if (!creditAmount || isNaN(amountRupees) || amountRupees <= 0) {
      setCreditError('Enter a valid amount in rupees.');
      return;
    }
    if (!creditReason.trim()) {
      setCreditError('Reason is required.');
      return;
    }
    const amountPaise = Math.round(amountRupees * 100);
    setCreditLoading(true);
    setCreditError('');
    setCreditSuccess('');
    try {
      const res = await fetch(`/api/admin/wallet/${userId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amountPaise, reason: creditReason.trim() }),
      });
      const data = await res.json() as { newBalancePaise?: number; error?: string };
      if (!res.ok) {
        setCreditError(data.error ?? 'Failed to credit wallet.');
        setCreditLoading(false);
        return;
      }
      setCreditSuccess(`₹${amountRupees} credited. New balance: ₹${((data.newBalancePaise ?? 0) / 100).toFixed(0)}`);
      setCreditAmount('');
      setCreditReason('');
      setShowCreditForm(false);
      onStatusChanged();
    } catch {
      setCreditError('Network error. Please try again.');
    } finally {
      setCreditLoading(false);
    }
  }

  return (
    <>
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 40, backdropFilter: 'blur(2px)' }} />
      <div style={{ position: 'fixed', top: 0, right: 0, bottom: 0, width: '480px', background: '#111', borderLeft: `1px solid ${COLORS.border}`, zIndex: 50, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid #1a1a1a', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, background: '#111', zIndex: 1 }}>
          <div>
            <div style={{ fontSize: '13px', color: COLORS.textFaint, marginBottom: '4px' }}>User Detail</div>
            <div style={{ fontSize: '15px', fontWeight: '600', color: COLORS.text }}>{detail?.user.full_name ?? '—'}</div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: `1px solid ${COLORS.border}`, color: COLORS.textMuted, borderRadius: '6px', padding: '6px 12px', cursor: 'pointer', fontSize: '13px' }}>Close</button>
        </div>

        <div style={{ padding: '24px', flex: 1 }}>
          {loading && <div style={{ color: COLORS.textFaint, fontSize: '13px', paddingTop: '32px', textAlign: 'center' }}>Loading…</div>}
          {error && <div style={{ background: COLORS.dangerBg, border: `1px solid ${COLORS.dangerBorder}`, color: COLORS.dangerText, borderRadius: '8px', padding: '12px 16px', fontSize: '13px' }}>{error}</div>}

          {detail && (
            <>
              {/* Status + wallet balance */}
              <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: '8px', padding: '16px', marginBottom: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <StatusBadge status={detail.user.is_active ? 'active' : 'inactive'} label={detail.user.is_active ? 'active' : 'suspended'} />
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '11px', color: COLORS.textFaint }}>Wallet Balance</div>
                  <div style={{ fontSize: '18px', fontWeight: '600', color: COLORS.text, marginTop: '2px' }}>{formatRupees(detail.wallet?.balance_paise ?? 0)}</div>
                </div>
              </div>

              {/* Info rows */}
              {([
                ['Phone', detail.user.phone_number + (detail.user.is_phone_verified ? ' ✓' : '')],
                ['Email', detail.user.email ?? '—'],
                ['Language', detail.user.preferred_language],
                ['Joined', formatDate(detail.user.created_at)],
              ] as [string, string][]).map(([label, value]) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #1a1a1a' }}>
                  <span style={{ fontSize: '12px', color: COLORS.textFaint }}>{label}</span>
                  <span style={{ fontSize: '13px', color: '#ccc' }}>{value}</span>
                </div>
              ))}

              {/* Wallet summary */}
              {detail.wallet && (
                <div style={{ marginTop: '20px' }}>
                  <div style={{ fontSize: '11px', color: COLORS.textFaint, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '10px' }}>Wallet</div>
                  <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: '8px', padding: '14px', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                    {[['Balance', detail.wallet.balance_paise], ['Total In', detail.wallet.total_credited_paise], ['Total Out', detail.wallet.total_debited_paise]].map(([label, paise]) => (
                      <div key={label as string}>
                        <div style={{ fontSize: '11px', color: COLORS.textFaint, marginBottom: '4px' }}>{label as string}</div>
                        <div style={{ fontSize: '13px', color: COLORS.text, fontWeight: '500' }}>{formatRupees(paise as number)}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recent bookings */}
              {detail.recentBookings.length > 0 && (
                <div style={{ marginTop: '20px' }}>
                  <div style={{ fontSize: '11px', color: COLORS.textFaint, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '10px' }}>Recent Bookings</div>
                  {detail.recentBookings.map((b) => (
                    <div key={b.id} style={{ background: COLORS.card, border: '1px solid #1a1a1a', borderRadius: '6px', padding: '10px 12px', marginBottom: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontSize: '12px', color: '#aaa', fontFamily: 'monospace' }}>{b.invoice_number}</div>
                        <div style={{ fontSize: '11px', color: COLORS.textFaint, marginTop: '2px' }}>{b.station_name} · Locker {b.locker_number}</div>
                        <div style={{ fontSize: '11px', color: '#444', marginTop: '2px' }}>{formatDate(b.scheduled_start)}</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '13px', color: COLORS.text }}>{formatRupees(b.final_amount_paise)}</div>
                        <div style={{ marginTop: '4px' }}>
                          <StatusBadge status={BOOKING_STATUS_VISUAL[b.status] ?? 'inactive'} label={b.status} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Devices */}
              {detail.devices.length > 0 && (
                <div style={{ marginTop: '20px' }}>
                  <div style={{ fontSize: '11px', color: COLORS.textFaint, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '10px' }}>Devices</div>
                  {detail.devices.map((d) => (
                    <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #1a1a1a' }}>
                      <span style={{ fontSize: '13px', color: '#aaa', textTransform: 'capitalize' }}>{d.platform}</span>
                      <span style={{ fontSize: '11px', color: COLORS.textFaint }}>Last active {formatDate(d.last_active_at)}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* ── Credit Wallet ────────────────────────────────────────────── */}
              <div style={{ marginTop: '24px', paddingTop: '20px', borderTop: '1px solid #1a1a1a' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <div style={{ fontSize: '12px', color: COLORS.textFaint, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Credit Wallet
                  </div>
                  <button
                    onClick={() => { setShowCreditForm((v) => !v); setCreditError(''); setCreditSuccess(''); }}
                    style={{ fontSize: '11px', color: COLORS.accent, background: 'none', border: 'none', cursor: 'pointer', padding: '0' }}
                  >
                    {showCreditForm ? 'Cancel' : '+ Add Credit'}
                  </button>
                </div>

                {creditSuccess && (
                  <div style={{ background: '#0a1a0a', border: '1px solid #1a4a1a', borderRadius: '6px', padding: '10px 12px', fontSize: '12px', color: COLORS.success, marginBottom: '10px' }}>
                    {creditSuccess}
                  </div>
                )}

                {showCreditForm && (
                  <div>
                    <div style={{ marginBottom: '10px' }}>
                      <label style={{ fontSize: '11px', color: COLORS.textFaint, display: 'block', marginBottom: '5px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Amount (₹) *</label>
                      <input
                        type="number"
                        value={creditAmount}
                        onChange={(e) => setCreditAmount(e.target.value)}
                        placeholder="e.g. 50"
                        min="1"
                        style={{ width: '100%', background: COLORS.bg, border: `1px solid ${COLORS.borderLight}`, borderRadius: '6px', color: COLORS.text, fontSize: '13px', padding: '8px 10px', outline: 'none', boxSizing: 'border-box' }}
                      />
                    </div>
                    <div style={{ marginBottom: '10px' }}>
                      <label style={{ fontSize: '11px', color: COLORS.textFaint, display: 'block', marginBottom: '5px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Reason *</label>
                      <textarea
                        value={creditReason}
                        onChange={(e) => setCreditReason(e.target.value)}
                        placeholder="e.g. Compensation for locker malfunction on 18 Jun"
                        rows={2}
                        style={{ width: '100%', background: COLORS.bg, border: `1px solid ${COLORS.borderLight}`, borderRadius: '6px', color: COLORS.text, fontSize: '13px', padding: '8px 10px', resize: 'vertical', boxSizing: 'border-box', outline: 'none', fontFamily: 'inherit' }}
                      />
                    </div>
                    {creditError && (
                      <div style={{ fontSize: '12px', color: COLORS.dangerText, marginBottom: '8px' }}>{creditError}</div>
                    )}
                    <button
                      onClick={() => void handleCreditWallet()}
                      disabled={creditLoading || !creditAmount || !creditReason.trim()}
                      style={{
                        width: '100%', padding: '10px', borderRadius: '7px',
                        background: creditLoading ? '#071407' : '#0a2a0a',
                        border: '1px solid #1a4a1a',
                        color: creditLoading || !creditAmount || !creditReason.trim() ? COLORS.textFaint : COLORS.success,
                        fontSize: '13px', fontWeight: '600',
                        cursor: creditLoading || !creditAmount || !creditReason.trim() ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {creditLoading ? 'Crediting…' : `Credit ₹${creditAmount || '0'} to Wallet`}
                    </button>
                    <div style={{ fontSize: '11px', color: COLORS.textFaint, marginTop: '6px' }}>
                      This credits the user's MLock wallet directly. The action is logged to the audit trail.
                    </div>
                  </div>
                )}
              </div>

              {/* ── Suspend / Reactivate ─────────────────────────────────────── */}
              <div style={{ marginTop: '20px', paddingTop: '20px', borderTop: '1px solid #1a1a1a' }}>
                {actionError && <div style={{ fontSize: '12px', color: COLORS.dangerText, marginBottom: '8px' }}>{actionError}</div>}
                {detail.user.is_active ? (
                  !showSuspendForm ? (
                    <button onClick={() => setShowSuspendForm(true)} style={{ width: '100%', padding: '10px', borderRadius: '8px', background: '#1a0808', border: '1px solid #4a1a1a', color: COLORS.dangerText, fontSize: '13px', cursor: 'pointer' }}>Suspend User</button>
                  ) : (
                    <div>
                      <div style={{ fontSize: '12px', color: COLORS.textMuted, marginBottom: '8px' }}>Reason for suspension</div>
                      <textarea value={suspendReason} onChange={(e) => setSuspendReason(e.target.value)} placeholder="Enter reason…" rows={3}
                        style={{ width: '100%', background: COLORS.bg, border: `1px solid ${COLORS.border}`, borderRadius: '6px', color: COLORS.text, fontSize: '13px', padding: '10px', resize: 'vertical', boxSizing: 'border-box', outline: 'none', fontFamily: 'inherit' }} />
                      <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                        <button onClick={() => { setShowSuspendForm(false); setSuspendReason(''); clearActionError(); }}
                          style={{ flex: 1, padding: '9px', borderRadius: '6px', background: 'none', border: `1px solid ${COLORS.border}`, color: COLORS.textMuted, fontSize: '13px', cursor: 'pointer' }}>Back</button>
                        <button onClick={() => void handleSuspend()} disabled={actionLoading || !suspendReason.trim()}
                          style={{ flex: 2, padding: '9px', borderRadius: '6px', background: actionLoading ? '#1a0808' : '#3a0808', border: '1px solid #5a1a1a', color: actionLoading ? COLORS.textMuted : COLORS.dangerText, fontSize: '13px', cursor: actionLoading ? 'not-allowed' : 'pointer' }}>
                          {actionLoading ? 'Suspending…' : 'Confirm Suspend'}
                        </button>
                      </div>
                    </div>
                  )
                ) : (
                  <button onClick={() => void handleReactivate()} disabled={actionLoading}
                    style={{ width: '100%', padding: '10px', borderRadius: '8px', background: actionLoading ? '#0a1a0a' : '#0a2a0a', border: '1px solid #1a4a1a', color: actionLoading ? COLORS.textMuted : COLORS.success, fontSize: '13px', cursor: actionLoading ? 'not-allowed' : 'pointer' }}>
                    {actionLoading ? 'Reactivating…' : 'Reactivate User'}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
