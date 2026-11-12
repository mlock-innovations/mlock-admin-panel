// ─── Refund form rules ────────────────────────────────────────────────────────
// Pure helpers behind the "Refund this payment" dialog: reading the amount the admin typed, working out
// what can still be refunded, deciding which methods are available, and the words shown to the admin.
// No React, no network, so every rule can be tested directly. The backend checks all of this again, so
// these rules only make the dialog friendly; they are never the only protection.

import { formatRupees } from '../../../utils/formatters';
import { paymentMethodLabel } from './payment-display';

export type RefundMethod = 'razorpay' | 'wallet';

/** Razorpay cannot refund a payment older than 6 months. 180 days is a slightly cautious stand-in. */
export const RAZORPAY_REFUND_WINDOW_DAYS = 180;
export const REFUND_REASON_MAX_LENGTH = 255;

const MAX_PAISE = 2_147_483_647; // the largest amount the database can hold
const MS_PER_DAY = 86_400_000;

const PLAIN_AMOUNT = /^\d+(\.\d{1,2})?$/;
const WESTERN_GROUPING = /^\d{1,3}(,\d{3})+(\.\d{1,2})?$/;
const INDIAN_GROUPING = /^\d{1,2}(,\d{2})*,\d{3}(\.\d{1,2})?$/;

/**
 * Turns what the admin typed into whole paise, or null when it cannot be trusted. Money is never
 * parsed as a floating-point number. Commas are only accepted in proper thousands grouping, so a typed
 * "1,25" is refused instead of being read as ₹125.
 */
export function parseRupeesToPaise(text: string): number | null {
  const trimmed = text.replace('\u20b9', '').trim();
  let cleaned = trimmed;
  if (trimmed.includes(',')) {
    if (!WESTERN_GROUPING.test(trimmed) && !INDIAN_GROUPING.test(trimmed)) return null;
    cleaned = trimmed.replace(/,/g, '');
  }
  if (!PLAIN_AMOUNT.test(cleaned)) return null;
  const [whole = '', fraction = ''] = cleaned.split('.');
  const paise = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  if (!Number.isSafeInteger(paise) || paise <= 0 || paise > MAX_PAISE) return null;
  return paise;
}

export interface RefundAmountRow {
  amount_paise: number;
  status: string;
}

export interface RefundableAmounts {
  refundedPaise: number;
  refundablePaise: number;
}

/** What can still be refunded. Pending and processed refunds count; a failed one moved no money. */
export function computeRefundable(paymentAmountPaise: number, refunds: readonly RefundAmountRow[]): RefundableAmounts {
  const refundedPaise = refunds.filter((refund) => refund.status !== 'failed').reduce((sum, refund) => sum + refund.amount_paise, 0);
  return { refundedPaise, refundablePaise: Math.max(0, paymentAmountPaise - refundedPaise) };
}

export interface RefundablePayment {
  payment_type: string;
  status: string;
  razorpay_payment_id: string | null;
  captured_at: string | null;
}

/** Why this payment cannot be refunded at all from here. Null means the Refund action can be offered. */
export function refundUnavailableReason(payment: RefundablePayment): string | null {
  if (payment.payment_type === 'wallet_topup') return 'A wallet top-up cannot be refunded from here.';
  if (payment.status !== 'captured') return 'Only captured payments can be refunded.';
  return null;
}

/** Why one method cannot be used for this payment. Null means it can. */
export function methodUnavailableReason(method: RefundMethod, payment: RefundablePayment, now: Date): string | null {
  if (method === 'wallet') return null;
  if (!payment.razorpay_payment_id) return 'This payment has no Razorpay payment on record.';
  if (payment.captured_at) {
    const capturedAt = new Date(payment.captured_at).getTime();
    if (!Number.isNaN(capturedAt) && (now.getTime() - capturedAt) / MS_PER_DAY > RAZORPAY_REFUND_WINDOW_DAYS) {
      return 'Razorpay cannot refund payments older than 6 months. Use the wallet instead.';
    }
  }
  return null;
}

/** The method the dialog starts on: back to the original payment method when possible, else the wallet. */
export function defaultRefundMethod(payment: RefundablePayment, now: Date): RefundMethod {
  return methodUnavailableReason('razorpay', payment, now) === null ? 'razorpay' : 'wallet';
}

export interface RefundFormErrors {
  amount: string | null;
  reason: string | null;
}

/** The message under each field, or null when that field is fine. */
export function refundFormErrors(input: { amountText: string; reason: string; refundablePaise: number }): RefundFormErrors {
  let amount: string | null = null;
  if (input.amountText.trim() === '') {
    amount = 'Enter the amount to refund.';
  } else {
    const paise = parseRupeesToPaise(input.amountText);
    if (paise === null) amount = 'Enter a valid amount in rupees, for example 250 or 250.50.';
    else if (input.refundablePaise <= 0) amount = 'This payment is already fully refunded.';
    else if (paise > input.refundablePaise) amount = `Only ${formatRupees(input.refundablePaise)} can still be refunded.`;
  }

  const reason = input.reason.trim();
  let reasonError: string | null = null;
  if (reason === '') reasonError = 'Enter a reason.';
  else if (reason.length > REFUND_REASON_MAX_LENGTH) reasonError = `Keep the reason to ${REFUND_REASON_MAX_LENGTH} characters or fewer.`;

  return { amount, reason: reasonError };
}

/** The sentence the admin reads before confirming: where the money goes and how long it takes. */
export function confirmationText(input: { method: RefundMethod; amountPaise: number; paymentMethod: string | null }): string {
  const amount = formatRupees(input.amountPaise);
  if (input.method === 'wallet') return `${amount} will be added to the customer\u2019s wallet right away.`;
  const label = paymentMethodLabel(input.paymentMethod);
  const where = label === '\u2014' ? 'original payment method' : `original payment method (${label})`;
  return `${amount} will be sent back to the customer\u2019s ${where}. It usually reaches their account in 5 to 7 working days.`;
}

/** Adds a next step to the two wallet problems an admin can fix. Every other message passes through unchanged. */
export function refundErrorHelp(message: string): string {
  if (/maximum wallet balance/i.test(message)) return `${message}. Choose the original payment method instead.`;
  if (/wallet is locked/i.test(message)) return `${message}. Unlock the wallet first, or refund to the original payment method.`;
  return message;
}

/** How a refund's method is shown in lists. Refunds made before methods were recorded read "Original payment method". */
export function refundMethodLabel(method: string): string {
  if (method === 'razorpay') return 'Original payment method';
  if (method === 'wallet') return 'Wallet';
  return 'Not recorded';
}

export interface RefundMethodOption {
  method: RefundMethod;
  label: string;
  /** Why this choice cannot be used right now. Null means it can. */
  unavailableReason: string | null;
}

const ROLE_REASON = 'Your role does not allow this.';

/**
 * The two ways to refund, each with the reason it is unavailable, if it is. A choice is unavailable
 * when the admin's role does not allow it, or when the payment itself rules it out.
 */
export function refundMethodOptions(input: {
  payment: RefundablePayment;
  paymentMethod: string | null;
  now: Date;
  canUseOriginal: boolean;
  canUseWallet: boolean;
}): RefundMethodOption[] {
  const paymentLabel = paymentMethodLabel(input.paymentMethod);
  const originalLabel = paymentLabel === '\u2014' ? 'Original payment method' : `Original payment method (${paymentLabel})`;
  return [
    {
      method: 'razorpay',
      label: originalLabel,
      unavailableReason: input.canUseOriginal ? methodUnavailableReason('razorpay', input.payment, input.now) : ROLE_REASON,
    },
    {
      method: 'wallet',
      label: 'Wallet',
      unavailableReason: input.canUseWallet ? methodUnavailableReason('wallet', input.payment, input.now) : ROLE_REASON,
    },
  ];
}

/** The first choice that can be used, or null when none can. */
export function pickDefaultMethod(options: readonly RefundMethodOption[]): RefundMethod | null {
  return options.find((option) => option.unavailableReason === null)?.method ?? null;
}

/** Paise written as rupees for the amount box: 5000 becomes "50.00". Whole-number maths only. */
export function paiseToRupeesText(paise: number): string {
  const whole = Math.trunc(paise / 100);
  const fraction = String(paise % 100).padStart(2, '0');
  return `${whole}.${fraction}`;
}

/** What the admin is told once the refund has been issued. */
export function refundSuccessMessage(input: { method: RefundMethod; amountPaise: number }): string {
  const amount = formatRupees(input.amountPaise);
  if (input.method === 'wallet') return `Refunded ${amount} to the customer\u2019s wallet.`;
  return `Refund of ${amount} sent to Razorpay. Once Razorpay processes it, it shows here as Sent to bank. The customer\u2019s bank usually credits it within 5\u20137 working days.`;
}
