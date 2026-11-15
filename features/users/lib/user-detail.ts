// ─── User detail helpers ──────────────────────────────────────────────────────
// Pure rules behind the user slide-over: how a few facts are labelled, and the
// checks an admin's input must pass before anything is sent. No React and no
// network, so they can be tested directly.

import type { Tone } from '@/components/shared/tone';
import { formatRupees } from '@/utils/formatters';
import { rupeesToPaise } from './user-display';

type MaybeText = string | null | undefined;

/** A reason for resetting a forgotten storage PIN must be at least this long. */
export const MIN_PIN_RESET_REASON_LENGTH = 5;

export interface PinState {
  label: string;
  tone: Tone;
}

/** How to describe the customer's storage PIN. A temporary PIN means support reset it. */
export function storagePinState(user: { has_pin?: boolean; storage_pin_is_temporary?: boolean }): PinState {
  if (user.storage_pin_is_temporary === true) return { label: 'Temporary, customer must change it', tone: 'warning' };
  if (user.has_pin === true) return { label: 'Set', tone: 'success' };
  return { label: 'Not set', tone: 'neutral' };
}

export interface EmailState {
  text: string;
  /** null when there is no email at all. */
  verified: boolean | null;
}

/** The email to show and whether the customer has verified it. */
export function emailState(email: MaybeText, verifiedAt: MaybeText): EmailState {
  const text = typeof email === 'string' ? email.trim() : '';
  if (text === '') return { text: 'No email', verified: null };
  const verified = typeof verifiedAt === 'string' && verifiedAt.trim() !== '';
  return { text, verified };
}

/** "English" for "en". Falls back to the raw code if it is not recognised, and a dash when empty. */
export function languageLabel(code: MaybeText): string {
  const value = typeof code === 'string' ? code.trim() : '';
  if (value === '') return '\u2014';
  try {
    return new Intl.DisplayNames(['en'], { type: 'language' }).of(value) ?? value;
  } catch {
    return value;
  }
}

export type CreditCheck = { ok: true; amountPaise: number; reason: string } | { ok: false; error: string };

/** Checks the add-credit form. The amount becomes exact whole paise; a reason is required. */
export function checkCreditInput(amountText: string, reasonText: string): CreditCheck {
  const amountPaise = rupeesToPaise(amountText);
  if (amountPaise === null) return { ok: false, error: 'Enter an amount in rupees, with at most two decimals.' };
  const reason = reasonText.trim();
  if (reason === '') return { ok: false, error: 'Reason is required.' };
  return { ok: true, amountPaise, reason };
}

/** True when the PIN-reset reason is long enough to send. */
export function isPinResetReasonValid(reason: string): boolean {
  return reason.trim().length >= MIN_PIN_RESET_REASON_LENGTH;
}

/** The confirmation shown after a credit succeeds. The balance is left out when the server did not report it. */
export function creditSuccessMessage(amountPaise: number, newBalancePaise: number | null): string {
  const credited = `${formatRupees(amountPaise)} credited.`;
  return newBalancePaise === null ? credited : `${credited} New balance: ${formatRupees(newBalancePaise)}`;
}
