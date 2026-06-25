// ─── BookingOverrideActions ───────────────────────────────────────────────────
// Override actions for a booking — force complete, force unlock, reassign locker.
// These are destructive admin-only actions. Each requires a reason and confirmation.
// Shown below the cancel action in BookingDetailPanel.

'use client';

import { useState } from 'react';
import { COLORS, CANCELLABLE_BOOKING_STATUSES } from '@/utils/constants';
import type { BookingStatus } from '@/utils/constants';

interface BookingOverrideActionsProps {
  bookingId: string;
  bookingStatus: string;
  lockerId: string;
  stationId: string;
  actionLoading: boolean;
  actionError: string;
  onForceComplete: (payload: { reason: string }) => Promise<boolean>;
  onForceUnlock: (payload: { reason: string; admin_note: string }) => Promise<boolean>;
  onActionSuccess: () => void;
  clearActionError: () => void;
}

type ActiveAction = 'force-complete' | 'force-unlock' | null;

const ACTION_CONFIG = {
  'force-complete': {
    label: 'Force Complete',
    description: 'Mark this booking as completed immediately. Frees the locker. Use when user has collected items but system did not register checkout.',
    buttonLabel: 'Confirm Force Complete',
    confirmingLabel: 'Completing…',
    color: '#ff9f0a',
    bg: '#141000',
    border: '#3a2800',
  },
  'force-unlock': {
    label: 'Force Unlock Locker',
    description: 'Send an emergency unlock command to the locker hardware. Use when a user is physically unable to open their locker.',
    buttonLabel: 'Send Unlock Command',
    confirmingLabel: 'Sending…',
    color: '#bf5af2',
    bg: '#140720',
    border: '#3a1a4a',
  },
} as const;

export function BookingOverrideActions({
  bookingId,
  bookingStatus,
  actionLoading,
  actionError,
  onForceComplete,
  onForceUnlock,
  onActionSuccess,
  clearActionError,
}: BookingOverrideActionsProps) {
  const [expanded, setExpanded] = useState(false);
  const [activeAction, setActiveAction] = useState<ActiveAction>(null);
  const [reason, setReason] = useState('');
  const [adminNote, setAdminNote] = useState('');

  const canOverride = CANCELLABLE_BOOKING_STATUSES.includes(bookingStatus as BookingStatus);

  if (!canOverride) return null;

  function openAction(action: ActiveAction) {
    setActiveAction(action);
    setReason('');
    setAdminNote('');
    clearActionError();
  }

  function closeAction() {
    setActiveAction(null);
    setReason('');
    setAdminNote('');
    clearActionError();
  }

  async function handleSubmit() {
    if (!reason.trim()) return;
    let success = false;
    if (activeAction === 'force-complete') {
      success = await onForceComplete({ reason: reason.trim() });
    } else if (activeAction === 'force-unlock') {
      success = await onForceUnlock({ reason: reason.trim(), admin_note: adminNote.trim() });
    }
    if (success) {
      onActionSuccess();
      closeAction();
    }
  }

  const config = activeAction ? ACTION_CONFIG[activeAction] : null;

  return (
    <div style={{ marginTop: '16px' }}>
      {/* Collapsible header */}
      <button
        onClick={() => setExpanded((e) => !e)}
        style={{
          width: '100%', padding: '10px 14px',
          background: '#111', border: `1px solid ${COLORS.border}`,
          borderRadius: '8px', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          color: COLORS.textMuted, fontSize: '12px', fontWeight: '600',
          textTransform: 'uppercase', letterSpacing: '0.05em',
        }}
      >
        <span>Override Actions</span>
        <span style={{ fontSize: '14px', color: COLORS.textFaint }}>
          {expanded ? '▲' : '▼'}
        </span>
      </button>

      {expanded && (
        <div style={{
          border: `1px solid ${COLORS.border}`,
          borderTop: 'none',
          borderRadius: '0 0 8px 8px',
          padding: '16px',
          background: '#0d0d0d',
        }}>
          <div style={{ fontSize: '11px', color: COLORS.textFaint, marginBottom: '14px', lineHeight: '1.6' }}>
            These actions bypass normal booking flow. Every action is logged to the audit trail with your admin ID.
          </div>

          {/* Action buttons — shown when no action is active */}
          {!activeAction && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {(Object.entries(ACTION_CONFIG) as [ActiveAction, typeof ACTION_CONFIG['force-complete']][]).map(([key, cfg]) => (
                <button
                  key={key}
                  onClick={() => openAction(key)}
                  disabled={actionLoading}
                  style={{
                    padding: '10px 14px', borderRadius: '7px', fontSize: '12px',
                    fontWeight: '600', cursor: actionLoading ? 'not-allowed' : 'pointer',
                    background: cfg.bg, border: `1px solid ${cfg.border}`,
                    color: cfg.color, textAlign: 'left',
                  }}
                >
                  {cfg.label}
                </button>
              ))}
            </div>
          )}

          {/* Active action form */}
          {activeAction && config && (
            <div>
              <div style={{
                padding: '10px 14px', borderRadius: '7px', marginBottom: '14px',
                background: config.bg, border: `1px solid ${config.border}`,
              }}>
                <div style={{ fontSize: '12px', fontWeight: '600', color: config.color, marginBottom: '4px' }}>
                  {config.label}
                </div>
                <div style={{ fontSize: '11px', color: COLORS.textFaint, lineHeight: '1.5' }}>
                  {config.description}
                </div>
              </div>

              <div style={{ marginBottom: '10px' }}>
                <label style={{ fontSize: '11px', color: COLORS.textFaint, display: 'block', marginBottom: '5px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Reason *
                </label>
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Describe why this override is necessary…"
                  rows={2}
                  style={{
                    width: '100%', background: COLORS.bg,
                    border: `1px solid ${COLORS.borderLight}`,
                    borderRadius: '6px', color: COLORS.text,
                    fontSize: '12px', padding: '8px 10px',
                    resize: 'vertical', boxSizing: 'border-box',
                    outline: 'none', fontFamily: 'inherit',
                  }}
                />
              </div>

              {activeAction === 'force-unlock' && (
                <div style={{ marginBottom: '10px' }}>
                  <label style={{ fontSize: '11px', color: COLORS.textFaint, display: 'block', marginBottom: '5px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Admin Note (optional)
                  </label>
                  <input
                    value={adminNote}
                    onChange={(e) => setAdminNote(e.target.value)}
                    placeholder="e.g. User called support, locker not responding"
                    style={{
                      width: '100%', background: COLORS.bg,
                      border: `1px solid ${COLORS.borderLight}`,
                      borderRadius: '6px', color: COLORS.text,
                      fontSize: '12px', padding: '8px 10px',
                      outline: 'none', boxSizing: 'border-box',
                    }}
                  />
                </div>
              )}

              {actionError && (
                <div style={{ fontSize: '12px', color: COLORS.dangerText, marginBottom: '10px' }}>
                  {actionError}
                </div>
              )}

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={closeAction}
                  style={{
                    flex: 1, padding: '9px', borderRadius: '6px',
                    background: 'none', border: `1px solid ${COLORS.border}`,
                    color: COLORS.textMuted, fontSize: '12px', cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={() => void handleSubmit()}
                  disabled={actionLoading || !reason.trim()}
                  style={{
                    flex: 2, padding: '9px', borderRadius: '6px',
                    background: actionLoading ? config.bg : config.bg,
                    border: `1px solid ${config.border}`,
                    color: actionLoading || !reason.trim() ? COLORS.textFaint : config.color,
                    fontSize: '12px', fontWeight: '600',
                    cursor: actionLoading || !reason.trim() ? 'not-allowed' : 'pointer',
                  }}
                >
                  {actionLoading ? config.confirmingLabel : config.buttonLabel}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
