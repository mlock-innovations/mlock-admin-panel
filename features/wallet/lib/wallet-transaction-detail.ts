import { formatShortId } from '../../../utils/formatters';
import { txDirection, type WalletTransaction } from './wallet-transactions';

/** Shown for a top-up that has no Razorpay steps to display. */
export const TOPUP_TRACE_EMPTY_MESSAGE =
  'No Razorpay steps were found for this top-up. The log only covers the newest 100 events on this wallet, so older top-ups may not have one.';

/**
 * What the wallet held just before this transaction.
 * Money in raised the balance, so it is balance after minus the amount; money out is the reverse.
 * Nothing when the direction is not known, so the screen never shows a made-up number.
 */
export function balanceBeforePaise(transaction: WalletTransaction): number | null {
  const direction = txDirection(transaction.type);
  if (direction === 'credit') return transaction.balance_after_paise - transaction.amount_paise;
  if (direction === 'debit') return transaction.balance_after_paise + transaction.amount_paise;
  return null;
}

/** A readable line for what the transaction is linked to, such as "Booking 8111051F". */
export function referenceLabel(transaction: WalletTransaction): string {
  const { reference_type: type, reference_id: id } = transaction;
  const shortId = id ? formatShortId(id) : null;

  if (!type) return 'No reference';

  switch (type) {
    case 'booking':
      return shortId ? `Booking ${shortId}` : 'Booking';
    case 'overtime':
      return shortId ? `Overtime on booking ${shortId}` : 'Overtime charge';
    case 'door_open':
      return shortId ? `Door left open on booking ${shortId}` : 'Door left open';
    case 'razorpay_payment':
      return 'Razorpay payment';
    case 'admin_manual_credit':
      return 'Added by an admin';
    case 'admin_manual_debit':
      return 'Deducted by an admin';
    default:
      return type;
  }
}
