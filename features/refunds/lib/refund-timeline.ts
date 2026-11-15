import type { Tone } from '../../../components/shared/tone';
import { isStalePending } from './refund-status';
import { replacementAmountText } from './refund-replacement';

export interface RefundTimelineInput {
  status: string;
  created_at: string;
  processed_at: string | null;
  updated_at: string;
  initiated_by: string | null;
  method?: string | null | undefined;
  /** For a wallet refund: the failed refund it replaces. */
  replaces_refund_id?: string | null | undefined;
  /** For a failed refund: the wallet refund that replaced it, with its amount and time. */
  replaced_by_refund_id?: string | null | undefined;
  replaced_by_amount_paise?: number | string | null | undefined;
  replaced_by_created_at?: string | null | undefined;
}

export type RefundTimelineKey = 'requested' | 'waiting' | 'processed' | 'failed' | 'replaced';

export interface RefundTimelineEvent {
  key: RefundTimelineKey;
  title: string;
  detail?: string;
  /** When it happened, or null when it has not happened yet. */
  at: string | null;
  tone: Tone;
  state: 'done' | 'current';
}

const HOUR_MS = 60 * 60 * 1000;

function requesterLabel(initiatedBy: string | null): string | null {
  switch (initiatedBy) {
    case 'user':
      return 'the customer';
    case 'admin':
      return 'an admin';
    case 'system':
      return 'the system';
    default:
      return null;
  }
}

// The story of one refund: it was requested, then it is waiting, refunded or failed, and a failed one may have been
// paid into the wallet instead. Only what the database actually records is shown, nothing is guessed.
export function buildRefundTimeline(refund: RefundTimelineInput, now: Date): RefundTimelineEvent[] {
  const who = requesterLabel(refund.initiated_by);
  const isWallet = refund.method === 'wallet';
  const requestedParts = [
    who === null ? null : `Requested by ${who}`,
    refund.initiated_by === 'razorpay' ? 'Made directly in the Razorpay dashboard' : null,
    refund.replaces_refund_id ? 'Replaces a refund that failed at Razorpay' : null,
  ].filter((part): part is string => part !== null);
  const requested: RefundTimelineEvent = {
    key: 'requested',
    title: 'Refund requested',
    ...(requestedParts.length === 0 ? {} : { detail: requestedParts.join('. ') }),
    at: refund.created_at,
    tone: 'neutral',
    state: 'done',
  };

  if (refund.status === 'pending') {
    if (isWallet) {
      return [
        requested,
        {
          key: 'waiting',
          title: 'Recording the wallet credit',
          detail: 'The wallet credit was started but is not recorded as finished. Check the customer\u2019s wallet history before doing anything else.',
          at: null,
          tone: 'warning',
          state: 'current',
        },
      ];
    }
    if (isStalePending(refund, now)) {
      const hours = Math.floor((now.getTime() - Date.parse(refund.created_at)) / HOUR_MS);
      return [
        requested,
        {
          key: 'waiting',
          title: 'Waiting for Razorpay',
          detail: `Waiting ${hours} hour${hours === 1 ? '' : 's'} with no confirmation from Razorpay. Check this refund in the Razorpay dashboard.`,
          at: null,
          tone: 'danger',
          state: 'current',
        },
      ];
    }
    return [
      requested,
      {
        key: 'waiting',
        title: 'Waiting for Razorpay',
        detail: 'Razorpay accepted the refund. Waiting for its confirmation.',
        at: null,
        tone: 'warning',
        state: 'current',
      },
    ];
  }

  if (refund.status === 'processed') {
    return [
      requested,
      {
        key: 'processed',
        title: isWallet ? 'Refunded' : 'Sent to bank',
        detail: isWallet ? 'The money was added to the customer\u2019s wallet.' : 'Razorpay processed the refund and sent it to the customer\u2019s bank. It usually appears in their account within 5\u20137 working days.',
        at: refund.processed_at ?? refund.updated_at,
        tone: 'success',
        state: 'done',
      },
    ];
  }

  if (refund.status === 'failed') {
    const replaced = Boolean(refund.replaced_by_refund_id);
    const failed: RefundTimelineEvent = {
      key: 'failed',
      title: 'Failed',
      detail: 'Razorpay reported that this refund failed.',
      at: refund.updated_at,
      tone: 'danger',
      state: replaced ? 'done' : 'current',
    };
    if (!replaced) return [requested, failed];
    return [
      requested,
      failed,
      {
        key: 'replaced',
        title: 'Refunded to wallet instead',
        detail: `The customer was paid ${replacementAmountText(refund.replaced_by_amount_paise)} into their wallet.`,
        at: refund.replaced_by_created_at ?? null,
        tone: 'success',
        state: 'current',
      },
    ];
  }

  return [requested];
}
