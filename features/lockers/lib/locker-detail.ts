// ─── Locker detail helpers ────────────────────────────────────────────────────
// Pure rules for the locker detail sheet: how database values are worded and which
// colour they get. The allowed values come from the CHECK constraints in
// mlock-backend/migrations/001_baseline.sql (locker_commands, admin_alerts).

import type { Tone } from '@/components/shared/tone';
import { capitalise } from './locker-display';

/** "unlock_authorized" becomes "Unlock authorized". Used for statuses and command types. */
export function humanise(value: string): string {
  return capitalise(value.replace(/_/g, ' ').trim());
}

/** Waiting states are grey, a finished command is green, a problem is red. */
export function commandStatusTone(status: string): Tone {
  switch (status) {
    case 'executed':
      return 'success';
    case 'acknowledged':
      return 'info';
    case 'failed':
    case 'timed_out':
      return 'danger';
    case 'expired':
      return 'warning';
    default:
      return 'neutral';
  }
}

export function alertSeverityTone(severity: string): Tone {
  switch (severity) {
    case 'critical':
      return 'danger';
    case 'high':
      return 'warning';
    case 'medium':
      return 'info';
    default:
      return 'neutral';
  }
}

export function alertStatusTone(status: string): Tone {
  switch (status) {
    case 'open':
      return 'warning';
    case 'acknowledged':
    case 'investigating':
      return 'info';
    case 'resolved':
    case 'auto_resolved':
      return 'success';
    default:
      return 'neutral';
  }
}

/** Alerts that are not resolved yet, whether or not someone has picked them up. */
export function openAlertCount(alerts: ReadonlyArray<{ status: string }>): number {
  return alerts.filter((alert) => alert.status !== 'resolved' && alert.status !== 'auto_resolved').length;
}

export interface AvailabilityNote {
  text: string;
  tone: Tone;
}

/**
 * One plain sentence about a locker nobody is using right now. Returns null when a booking
 * is current, because then the booking itself is the story.
 * "reserved" is normal while a booking waits for payment, so it is not flagged.
 */
export function lockerAvailabilityNote(status: string, hasCurrentBooking: boolean): AvailabilityNote | null {
  if (hasCurrentBooking) return null;
  switch (status) {
    case 'available':
      return { text: 'Free to book.', tone: 'success' };
    case 'maintenance':
      return { text: 'Out of service. Customers cannot book it.', tone: 'warning' };
    case 'offline':
      return { text: 'Offline. Customers cannot book it.', tone: 'danger' };
    case 'reserved':
      return { text: 'Held for a booking that has not started yet.', tone: 'neutral' };
    case 'occupied':
      return { text: 'Marked occupied, but no confirmed or active booking was found. It may be stuck.', tone: 'warning' };
    default:
      return { text: humanise(status), tone: 'neutral' };
  }
}

/** Up to two capital letters for an avatar: "Saif Ali" gives SA. A missing name gives "?". */
export function customerInitials(name: string | null | undefined): string {
  const words = (name ?? '').trim().split(/\s+/).filter((word) => word !== '');
  const first = words[0];
  if (first === undefined) return '?';
  const last = words.length > 1 ? words[words.length - 1] : undefined;
  const letters = [first, last].filter((word): word is string => word !== undefined).map((word) => [...word][0] ?? '');
  return letters.join('').toUpperCase();
}

/** Deleting needs the locker number typed back exactly. Spaces around it are ignored; capitals are not. */
export function canConfirmLockerDelete(typed: string, lockerNumber: string): boolean {
  const expected = lockerNumber.trim();
  return expected !== '' && typed.trim() === expected;
}

export interface ActionRules {
  canChangeStatus: boolean;
  canDelete: boolean;
  statusNote: string | null;
  deleteNote: string | null;
}

/**
 * Which actions are safe on a locker right now. The backend does not check this yet, so the
 * panel does: a locker a customer has must not be freed or deleted from under them.
 */
export function lockerActionRules(status: string, hasCurrentBooking: boolean): ActionRules {
  if (hasCurrentBooking) {
    const note = 'A customer has this locker right now. Finish or cancel the booking first.';
    return { canChangeStatus: false, canDelete: false, statusNote: note, deleteNote: note };
  }
  if (status === 'reserved') {
    return {
      canChangeStatus: true,
      canDelete: false,
      statusNote: 'Held for a booking that may still be in progress. Change it only if you are sure it is stuck.',
      deleteNote: 'Held for a booking. It can be deleted once it is released.',
    };
  }
  if (status === 'occupied') {
    return {
      canChangeStatus: true,
      canDelete: false,
      statusNote: 'Marked occupied, but no confirmed or active booking was found. Set it to Available only if it is empty.',
      deleteNote: 'Marked occupied. Free it first by setting it to Available.',
    };
  }
  return { canChangeStatus: true, canDelete: true, statusNote: null, deleteNote: null };
}
