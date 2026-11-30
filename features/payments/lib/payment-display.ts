// ─── Payment display rules ────────────────────────────────────────────────────
// Pure helpers that decide how a payment's raw values are shown in the Payments
// table and detail sheet: tag colours, readable labels and fallbacks. No React,
// no network, so they can be tested directly.

import type { Tone } from '../../../components/shared/tone';

/** "wallet_topup" becomes "Wallet topup", "" stays "". */
function humanise(value: string): string {
  const text = value.replace(/_/g, ' ').trim();
  return text === '' ? '' : text.charAt(0).toUpperCase() + text.slice(1);
}

const STATUS_TONE: Record<string, Tone> = {
  created: 'neutral',
  authorized: 'info',
  captured: 'success',
  failed: 'danger',
  refunded: 'warning',
};

/** Tag colour for a payment status. A status we do not know about reads as calm grey. */
export function paymentStatusTone(status: string): Tone {
  return STATUS_TONE[status] ?? 'neutral';
}

/** "captured" becomes "Captured". */
export function paymentStatusLabel(status: string): string {
  return humanise(status);
}

/** The two kinds of payment: money paid for a booking, and money added to a wallet. */
export function paymentTypeLabel(type: string): string {
  if (type === 'booking') return 'Booking';
  if (type === 'wallet_topup') return 'Wallet top-up';
  return humanise(type);
}

export function paymentTypeTone(type: string): Tone {
  return type === 'booking' ? 'info' : 'neutral';
}

const METHOD_LABEL: Record<string, string> = {
  upi: 'UPI',
  card: 'Card',
  netbanking: 'Net banking',
  wallet: 'Wallet',
  emi: 'EMI',
  paylater: 'Pay later',
};

/** How the customer paid. A payment that has not been paid yet has no method, shown as a dash. */
export function paymentMethodLabel(method: string | null): string {
  if (method === null || method.trim() === '') return '—';
  return METHOD_LABEL[method] ?? humanise(method);
}

export interface CustomerLines {
  primary: string;
  secondary: string | null;
}

/**
 * The customer cell: name over phone. When neither is known, an account that exists
 * is an "Unnamed user" and a payment with no account says nobody is on record.
 */
export function describeCustomer(name: string | null, phone: string | null, hasAccount = false): CustomerLines {
  const cleanName = name?.trim() ?? '';
  const cleanPhone = phone?.trim() ?? '';
  if (cleanName !== '') return { primary: cleanName, secondary: cleanPhone !== '' ? cleanPhone : null };
  if (cleanPhone !== '') return { primary: cleanPhone, secondary: null };
  return { primary: hasAccount ? 'Unnamed user' : 'No customer on record', secondary: null };
}

/** A receipt only makes sense for money that was actually paid: captured, or later refunded. */
export function isReceiptAvailable(status: string): boolean {
  return status === 'captured' || status === 'refunded';
}

/** A Razorpay id cut to a readable length for the table. The detail sheet shows the whole id. */
export function shortGatewayRef(ref: string | null, maxLength = 14): string {
  if (ref === null || ref === '') return '—';
  return ref.length <= maxLength ? ref : `${ref.slice(0, maxLength)}…`;
}

/** Tag colour for a refund: processed is good news, pending is waiting, failed needs a look. */
export function refundStatusTone(status: string): Tone {
  if (status === 'processed') return 'success';
  if (status === 'pending') return 'warning';
  if (status === 'failed') return 'danger';
  return 'neutral';
}
