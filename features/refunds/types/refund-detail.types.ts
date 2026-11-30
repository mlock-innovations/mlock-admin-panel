import type { Refund } from './refund.types';

// What the refund detail request returns: the list row plus a few more facts from the booking and the payment.
export interface RefundDetail extends Refund {
  user_id: string | null;
  updated_at: string;
  booking_status: string | null;
  payment_amount_paise: number | null;
  /** The wallet refund that replaced this failed refund, if any. */
  replaced_by_refund_id?: string | null;
  replaced_by_amount_paise?: number | null;
  replaced_by_status?: string | null;
  replaced_by_created_at?: string | null;
  /** For a wallet refund: the failed refund it replaces. */
  replaces_refund_id?: string | null;
}
