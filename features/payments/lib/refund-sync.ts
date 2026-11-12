// "Sync with Razorpay" for one payment: asks Razorpay for every refund on it and brings our records in line.
// It records refunds made directly in the Razorpay dashboard and corrects refunds whose status update never arrived.
// This file decides when the button is offered, checks the backend's answer, and turns it into a sentence.

export interface RefundSyncResult {
  /** How many refunds Razorpay lists on the payment. */
  razorpayRefundCount: number;
  /** Refunds made outside this panel that were recorded for the first time. */
  recorded: number;
  /** Refunds we already had whose status was brought in line with Razorpay. */
  repaired: number;
  unchanged: number;
  /** Refunds sent from this system that are still being saved, left alone on purpose. */
  ourOwnSkipped: number;
  /** Refunds where Razorpay and our records disagree. A critical alert was raised. */
  conflicts: number;
  /** Refunds that could not be recorded. */
  problems: number;
  /** The backend's own plain sentence about what happened. */
  note: string;
}

export interface SyncablePayment {
  razorpay_payment_id?: string | null | undefined;
}

/** Syncing can change records, so it needs write access, and the payment must have a Razorpay payment to ask about. */
export function canSyncRefunds(payment: SyncablePayment, canWrite: boolean): boolean {
  const razorpayPaymentId = payment.razorpay_payment_id;
  return canWrite && typeof razorpayPaymentId === 'string' && razorpayPaymentId.trim() !== '';
}

const COUNT_KEYS = ['razorpayRefundCount', 'recorded', 'repaired', 'unchanged', 'ourOwnSkipped', 'conflicts', 'problems'] as const;

/** Checks the backend's answer before the panel shows it. Throws when it is not a sync result. */
export function parseRefundSyncResult(raw: unknown): RefundSyncResult {
  if (typeof raw !== 'object' || raw === null) throw new Error('Unexpected answer from the server');
  const body = raw as Record<string, unknown>;
  const counts = {} as Record<(typeof COUNT_KEYS)[number], number>;
  for (const key of COUNT_KEYS) {
    const value = body[key];
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) throw new Error('Unexpected answer from the server');
    counts[key] = value;
  }
  return { ...counts, note: typeof body['note'] === 'string' ? body['note'] : '' };
}

export interface SyncNotice {
  text: string;
  /** True when the admin has something to follow up on, so the message can be shown as a warning. */
  isProblem: boolean;
}

export function syncNotice(result: RefundSyncResult): SyncNotice {
  const base = result.note !== '' ? result.note : 'Razorpay was checked.';
  const isProblem = result.conflicts > 0 || result.problems > 0;
  return { text: isProblem ? `${base} Check the Alerts page for what needs a look.` : base, isProblem };
}
