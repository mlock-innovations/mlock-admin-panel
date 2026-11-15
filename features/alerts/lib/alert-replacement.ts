import { alertHandledText } from '../../refunds/lib/refund-replacement';
import { alertNextStep } from './alert-display';

export interface AlertRefundReplacement {
  replaced_by_refund_id?: string | null | undefined;
  replaced_by_amount_paise?: number | string | null | undefined;
}

const REFUND_FAILED_ALERT = 'REFUND_FAILED_AT_RAZORPAY';

// True when this is a "refund failed at Razorpay" alert and that refund was already paid into the wallet instead.
export function isHandledByWalletRefund(alertType: string, refund: AlertRefundReplacement | null | undefined): boolean {
  return alertType.toUpperCase() === REFUND_FAILED_ALERT && Boolean(refund?.replaced_by_refund_id);
}

// What the admin should do about this alert: nothing more when it is already handled, otherwise the usual advice.
export function alertWhatToDo(alertType: string, refund: AlertRefundReplacement | null | undefined): string | null {
  if (isHandledByWalletRefund(alertType, refund)) return alertHandledText(refund?.replaced_by_amount_paise);
  return alertNextStep(alertType);
}
