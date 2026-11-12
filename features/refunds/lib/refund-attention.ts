import type { Tone } from '../../../components/shared/tone';
import { formatNumber, formatRupees } from '../../../utils/formatters';
import { failedNeedingAttention, type RefundSummaryTotals } from './refund-summary';

export interface RefundAttention {
  tone: Tone;
  title: string;
  description: string;
}

// The banner above the refunds list. It appears only while at least one failed refund still needs attention. A failed refund already paid into the wallet instead does not count.
export function refundAttention(totals: RefundSummaryTotals): RefundAttention | null {
  const { count, totalPaise } = failedNeedingAttention(totals);
  if (count === 0) return null;
  const title = count === 1 ? '1 failed refund needs attention' : `${formatNumber(count)} failed refunds need attention`;
  return {
    tone: 'danger',
    title,
    description: `${formatRupees(totalPaise)} has not reached customers. Open the refund to pay the customer into their wallet instead, or check it in the Razorpay dashboard.`,
  };
}
