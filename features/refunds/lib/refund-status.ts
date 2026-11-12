import type { Tone } from '../../../components/shared/tone';

// The only statuses the database allows for a refund (see the refunds_status_check rule in the backend migration).
// "pending" means Razorpay accepted the refund and we are waiting for its confirmation message.
export const REFUND_STATUS_VALUES = ['pending', 'processed', 'failed'] as const;

export type RefundStatusValue = (typeof REFUND_STATUS_VALUES)[number];

// A pending refund older than this has most likely missed its confirmation from Razorpay.
export const STALE_PENDING_HOURS = 24;

const LABELS: Record<RefundStatusValue, string> = {
  pending: 'Pending',
  processed: 'Processed',
  failed: 'Failed',
};

const TONES: Record<RefundStatusValue, Tone> = {
  pending: 'warning',
  processed: 'success',
  failed: 'danger',
};

export function isRefundStatus(value: string): value is RefundStatusValue {
  return (REFUND_STATUS_VALUES as readonly string[]).includes(value);
}

// An unknown status is shown as it arrived, so a new backend status is never hidden.
// "Processed" means Razorpay has sent the refund on. For a refund to the original payment method that is not yet money in the
// customer's account: their bank usually credits it in 5-7 working days, so it reads "Sent to bank". A wallet refund really is
// in the wallet, so it reads "Refunded". Without a known method it stays "Processed", which is true for both.
export function refundStatusLabel(status: string, method?: string | null | undefined): string {
  if (status === 'processed') {
    if (method === 'wallet') return 'Refunded';
    if (method === 'razorpay') return 'Sent to bank';
  }
  return isRefundStatus(status) ? LABELS[status] : status;
}

export function refundStatusTone(status: string): Tone {
  return isRefundStatus(status) ? TONES[status] : 'neutral';
}

export interface StatusFilterOption {
  value: string;
  label: string;
  tone?: Tone;
}

// The empty value means "no status filter".
export const STATUS_FILTER_OPTIONS: StatusFilterOption[] = [
  { value: '', label: 'All' },
  ...REFUND_STATUS_VALUES.map((status) => ({
    value: status,
    label: LABELS[status],
    tone: TONES[status],
  })),
];

export interface RefundAge {
  status: string;
  created_at: string;
}

export function isStalePending(
  refund: RefundAge,
  now: Date,
  thresholdHours: number = STALE_PENDING_HOURS,
): boolean {
  if (refund.status !== 'pending') return false;
  const createdAt = Date.parse(refund.created_at);
  if (Number.isNaN(createdAt)) return false;
  return now.getTime() - createdAt >= thresholdHours * 60 * 60 * 1000;
}
