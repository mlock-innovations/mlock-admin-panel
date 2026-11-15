import { formatNumber } from '../../../utils/formatters';
import type { BookingDueStatus } from '../types/wallet.types';

// The tabs of the wallet detail, in order. The first is the one shown when the address has no ?tab=.
export const WALLET_TABS = ['transactions', 'charges', 'actions'] as const;
export type WalletTab = (typeof WALLET_TABS)[number];

// How many of the customer's charges are still pending. Nothing while the charges are not loaded,
// so a tab never shows a made-up zero.
export function pendingDueCount(data: { dues: readonly { status: BookingDueStatus }[] } | null): number | null {
  if (data === null) return null;
  return data.dues.filter((due) => due.status === 'pending').length;
}

export interface WalletTabLabelInput {
  /** How many transactions the wallet has, or null until it is loaded. */
  transactionTotal: number | null;
  /** How many charges are pending, or null until they are loaded. */
  pendingCount: number | null;
}

// The text on each tab. A number is only added when it is known and worth showing.
export function buildWalletTabLabels(input: WalletTabLabelInput): Record<WalletTab, string> {
  const { transactionTotal, pendingCount } = input;
  return {
    transactions: transactionTotal === null ? 'Transactions' : `Transactions (${formatNumber(transactionTotal)})`,
    charges: pendingCount !== null && pendingCount > 0 ? `Charges (${formatNumber(pendingCount)} pending)` : 'Charges',
    actions: 'Actions',
  };
}
