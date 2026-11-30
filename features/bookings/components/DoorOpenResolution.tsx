// ─── DoorOpenResolution ───────────────────────────────────────────────────────
// Support tool for a booking whose user has checked out but whose door never
// closed. The admin picks why it happened; the backend decides the money
// (user_intentional charges the extra time, every other reason waives it).
// Shown only while the booking is still active AND a checkout was requested.

'use client';

import { useState } from 'react';
import { COLORS } from '@/utils/constants';
import type {
  BookingEvent,
  DoorOpenResolutionReason,
  ResolveDoorOpenPayload,
  ResolveDoorOpenResult,
} from '../types/booking.types';

interface DoorOpenResolutionProps {
  bookingStatus: string;
  events: BookingEvent[];
  actionLoading: boolean;
  actionError: string;
  resolveResult: ResolveDoorOpenResult | null;
  onResolve: (payload: ResolveDoorOpenPayload) => Promise<boolean>;
  onDone: () => void;
  clearActionError: () => void;
}

const REASONS: { value: DoorOpenResolutionReason; label: string; hint: string }[] = [
  { value: 'user_intentional', label: 'User left it open on purpose', hint: 'The extra time is charged to the user.' },
  { value: 'door_jam', label: 'Door jam', hint: 'Not the user’s fault. The extra charge is waived.' },
  { value: 'sensor_issue', label: 'Sensor issue', hint: 'Not the user’s fault. The extra charge is waived.' },
  { value: 'hardware_problem', label: 'Hardware problem', hint: 'Not the user’s fault. The extra charge is waived.' },
  { value: 'other', label: 'Other (note required)', hint: 'The extra charge is waived. Explain why in the note.' },
];

function rupees(paise: number): string {
  return `₹${(paise / 100).toFixed(2)}`;
}

function describeResult(r: ResolveDoorOpenResult): string {
  if (r.charged) {
    return `Charged ${rupees(r.amount_paise)} for ${r.extra_minutes} extra minute${r.extra_minutes === 1 ? '' : 's'}. The booking is now completed.`;
  }
  if (r.reason === 'user_intentional' && r.charge_skipped_reason) {
    return `Nothing was charged (${r.charge_skipped_reason.replace(/_/g, ' ')}). The booking is now completed.`;
  }
  return 'The extra charge was waived. The booking is now completed.';
}

export function DoorOpenResolution({
  bookingStatus,
  events,
  actionLoading,
  actionError,
  resolveResult,
  onResolve,
  onDone,
  clearActionError,
}: DoorOpenResolutionProps) {
  const [reason, setReason] = useState<DoorOpenResolutionReason | null>(null);
  const [note, setNote] = useState('');

  // Once resolved, keep showing the outcome until the admin dismisses it.
  if (resolveResult) {
    return (
      <div style={{ marginTop: '16px', padding: '14px', borderRadius: '8px', background: '#0a1a10', border: '1px solid #1a4a2a' }}>
        <div style={{ fontSize: '12px', fontWeight: 600, color: '#30d158', marginBottom: '6px' }}>Door-open issue resolved</div>
        <div style={{ fontSize: '12px', color: COLORS.text, lineHeight: 1.5, marginBottom: '12px' }}>{describeResult(resolveResult)}</div>
        <button
          onClick={onDone}
          style={{ padding: '8px 14px', borderRadius: '6px', background: 'none', border: `1px solid ${COLORS.border}`, color: COLORS.textMuted, fontSize: '12px', cursor: 'pointer' }}
        >
          Done
        </button>
      </div>
    );
  }

  const checkoutRequested = events.some((e) => e.event_type === 'checkout_requested');
  if (bookingStatus !== 'active' || !checkoutRequested) return null;

  const noteMissing = reason === 'other' && !note.trim();
  const canSubmit = reason !== null && !noteMissing && !actionLoading;

  async function handleSubmit() {
    if (reason === null || !canSubmit) return;
    const trimmed = note.trim();
    const payload: ResolveDoorOpenPayload = trimmed ? { reason, note: trimmed } : { reason };
    await onResolve(payload);
  }

  return (
    <div style={{ marginTop: '16px', padding: '14px', borderRadius: '8px', background: '#141000', border: '1px solid #3a2800' }}>
      <div style={{ fontSize: '12px', fontWeight: 600, color: '#ff9f0a', marginBottom: '4px' }}>
        Checked out — door not closed yet
      </div>
      <div style={{ fontSize: '11px', color: COLORS.textFaint, lineHeight: 1.6, marginBottom: '12px' }}>
        The user checked out but the door has not closed, so the booking is still open. After contacting the user, choose what
        happened. This completes the booking and frees the locker.
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '12px' }}>
        {REASONS.map((r) => {
          const selected = reason === r.value;
          return (
            <button
              key={r.value}
              onClick={() => { setReason(r.value); clearActionError(); }}
              disabled={actionLoading}
              style={{
                textAlign: 'left', padding: '9px 12px', borderRadius: '7px', cursor: actionLoading ? 'not-allowed' : 'pointer',
                background: selected ? '#1f1700' : '#0d0d0d',
                border: `1px solid ${selected ? '#ff9f0a' : COLORS.border}`,
              }}
            >
              <div style={{ fontSize: '12px', fontWeight: 600, color: selected ? '#ff9f0a' : COLORS.text }}>{r.label}</div>
              <div style={{ fontSize: '11px', color: COLORS.textFaint, marginTop: '2px' }}>{r.hint}</div>
            </button>
          );
        })}
      </div>

      <label style={{ fontSize: '11px', color: COLORS.textFaint, display: 'block', marginBottom: '5px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        Note {reason === 'other' ? '*' : '(optional)'}
      </label>
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        maxLength={500}
        rows={2}
        placeholder="e.g. User called support, door latch was stuck"
        style={{
          width: '100%', background: COLORS.bg, border: `1px solid ${COLORS.borderLight}`, borderRadius: '6px',
          color: COLORS.text, fontSize: '12px', padding: '8px 10px', resize: 'vertical', boxSizing: 'border-box',
          outline: 'none', fontFamily: 'inherit', marginBottom: '10px',
        }}
      />

      {actionError && (
        <div style={{ fontSize: '12px', color: COLORS.dangerText, marginBottom: '10px' }}>{actionError}</div>
      )}

      <button
        onClick={() => void handleSubmit()}
        disabled={!canSubmit}
        style={{
          width: '100%', padding: '9px', borderRadius: '6px', background: '#141000', border: '1px solid #3a2800',
          color: canSubmit ? '#ff9f0a' : COLORS.textFaint, fontSize: '12px', fontWeight: 600,
          cursor: canSubmit ? 'pointer' : 'not-allowed',
        }}
      >
        {actionLoading ? 'Resolving…' : 'Resolve and complete booking'}
      </button>
    </div>
  );
}
