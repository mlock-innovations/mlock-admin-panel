// "Check with Razorpay": asks Razorpay what really happened to a refund and brings our status in line.
// This file decides when the button is offered and turns the answer into a sentence an admin can act on.

export type CheckOutcome = 'processed' | 'failed' | 'waiting' | 'unchanged' | 'conflict' | 'not_found_at_razorpay';

export type BankReferenceKind = 'ARN' | 'RRN' | 'UTR';

/** The reference number the bank gives for a processed refund. The customer can quote it to their bank. */
export interface BankReference {
  kind: BankReferenceKind;
  value: string;
}

export interface RefundCheckResult {
  outcome: CheckOutcome;
  /** The backend's own plain sentence about what happened. */
  note: string;
  razorpayStatus: string | null;
  bankReference: BankReference | null;
}

export interface CheckableRefund {
  status: string;
  method?: string | null | undefined;
}

/**
 * Only a pending refund sent to the original payment method can be checked with Razorpay. A refund with no
 * recorded method is an older Razorpay refund. Checking can change a refund's status, so it needs write access.
 */
export function canCheckRefund(refund: CheckableRefund, canWrite: boolean): boolean {
  return canWrite && refund.status === 'pending' && refund.method !== 'wallet';
}

export function bankReferenceText(reference: BankReference): string {
  return `${reference.kind} ${reference.value}`;
}

export interface CheckNotice {
  text: string;
  /** True when the admin has something to follow up on, so the message can be shown as a warning. */
  isProblem: boolean;
}

export function checkNotice(result: RefundCheckResult): CheckNotice {
  switch (result.outcome) {
    case 'processed': {
      const base = 'Razorpay confirms this refund was processed. Its status is now Processed.';
      return { text: result.bankReference ? `${base} Bank reference: ${bankReferenceText(result.bankReference)}.` : base, isProblem: false };
    }
    case 'failed':
      return {
        text: 'Razorpay says this refund failed. Its status is now Failed and an alert was raised. Check the refund in your Razorpay dashboard to see why, then refund the customer to their wallet instead if needed.',
        isProblem: true,
      };
    case 'waiting':
      return { text: 'Razorpay is still processing this refund. Check again later.', isProblem: false };
    case 'unchanged':
      return { text: result.note, isProblem: false };
    case 'conflict':
      return { text: `A critical alert was raised for the team. ${result.note}`, isProblem: true };
    case 'not_found_at_razorpay':
      return { text: result.note, isProblem: true };
    default:
      return { text: result.note || 'Razorpay was checked.', isProblem: false };
  }
}
