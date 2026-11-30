import type { Tone } from '../../../components/shared/tone';
import { alertStatusLabel, alertStatusTone, isActiveAlertStatus, severityLabel, severityTone } from './alert-display';

// Small rules for the Alerts page: amounts, filter choices, what an admin may do, and the resolve note check.

export const RESOLVE_NOTE_MIN_LENGTH = 10;

export interface AlertFilterOption {
  value: string;
  label: string;
  tone?: Tone;
}

const ALL: AlertFilterOption = { value: '', label: 'All' };

export const ALERT_STATUS_FILTER_OPTIONS: AlertFilterOption[] = [
  ALL,
  ...(['open', 'acknowledged', 'investigating', 'resolved'] as const).map((value) => ({
    value,
    label: alertStatusLabel(value),
    tone: alertStatusTone(value),
  })),
];

export const ALERT_SEVERITY_FILTER_OPTIONS: AlertFilterOption[] = [
  ALL,
  ...(['critical', 'high', 'medium', 'low'] as const).map((value) => ({
    value,
    label: severityLabel(value),
    tone: severityTone(value),
  })),
];

export const ALERT_CATEGORY_FILTER_OPTIONS: AlertFilterOption[] = [
  ALL,
  { value: 'payment', label: 'Payment' },
  { value: 'refund', label: 'Refund' },
  { value: 'hardware', label: 'Hardware' },
  { value: 'booking', label: 'Booking' },
];

// The amount in paise, or null when there is none. The backend may send a number or numeric text.
export function alertAmountPaise(value: number | string | null): number | null {
  if (typeof value === 'number') return Number.isSafeInteger(value) && value >= 0 ? value : null;
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) {
    const parsed = Number(value.trim());
    return Number.isSafeInteger(parsed) ? parsed : null;
  }
  return null;
}

export function notifiedLabel(userNotified: boolean | null): string {
  return userNotified === true ? 'Customer notified' : 'Customer not notified';
}

// The backend only acknowledges an open alert.
export function canAcknowledgeAlert(status: string): boolean {
  return status === 'open';
}

// The backend resolves any alert that is still active.
export function canResolveAlert(status: string): boolean {
  return isActiveAlertStatus(status);
}

export function resolveNoteError(note: string): string | null {
  return note.trim().length < RESOLVE_NOTE_MIN_LENGTH ? `Write at least ${RESOLVE_NOTE_MIN_LENGTH} characters about what was done.` : null;
}
