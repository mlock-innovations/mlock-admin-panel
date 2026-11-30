import { formatRupees } from '../../../utils/formatters';

export const REFUND_TABS = ['details', 'timeline'] as const;

export type RefundTab = (typeof REFUND_TABS)[number];

// Who started the refund, in words an admin would use.
export function initiatedByLabel(initiatedBy: string | null): string {
  switch (initiatedBy) {
    case 'user':
      return 'Customer';
    case 'admin':
      return 'Admin';
    case 'system':
      return 'System';
    case 'razorpay':
      return 'Razorpay dashboard';
    default:
      return 'Not recorded';
  }
}

// A short note under the refund amount: the whole payment or only part of it.
export function refundPaymentNote(amountPaise: number, paymentAmountPaise: number | null): string | null {
  if (paymentAmountPaise === null || paymentAmountPaise <= 0) return null;
  if (amountPaise === paymentAmountPaise) return `Full refund of the ${formatRupees(paymentAmountPaise)} payment`;
  if (amountPaise < paymentAmountPaise) return `Part of the ${formatRupees(paymentAmountPaise)} payment`;
  return null;
}
