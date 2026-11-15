import type { Tone } from '../../../components/shared/tone';
import { formatNumber, formatRupees } from '../../../utils/formatters';

// One row of a user's wallet ledger, as the admin API returns it.
export interface WalletTransaction {
  id: string;
  type: string;
  amount_paise: number;
  balance_after_paise: number;
  description: string;
  created_at: string;
  reference_id?: string | null;
  reference_type?: string | null;
}

export type TxDirection = 'credit' | 'debit' | 'unknown';

// Every type the backend writes (wallet.types.ts in the backend).
const TX_LABEL = new Map<string, string>([
  ['credit_topup', 'Top-up'],
  ['credit_refund', 'Refund'],
  ['credit_cashback', 'Cashback'],
  ['credit_admin', 'Admin credit'],
  ['debit_booking', 'Booking'],
  ['debit_admin', 'Admin deduction'],
  ['debit_booking_due', 'Outstanding charge'],
]);

const TX_TONE = new Map<string, Tone>([
  ['credit_topup', 'success'],
  ['credit_refund', 'info'],
  ['credit_cashback', 'success'],
  ['credit_admin', 'info'],
  ['debit_booking', 'neutral'],
  ['debit_admin', 'danger'],
  ['debit_booking_due', 'warning'],
]);

export function txLabel(type: string): string {
  const known = TX_LABEL.get(type);
  if (known !== undefined) return known;
  const spaced = type.replace(/_/g, ' ').trim();
  if (spaced === '') return 'Transaction';
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

export function txDirection(type: string): TxDirection {
  if (type.startsWith('credit_')) return 'credit';
  if (type.startsWith('debit_')) return 'debit';
  return 'unknown';
}

export function txTone(type: string): Tone {
  return TX_TONE.get(type) ?? 'neutral';
}

// "+₹2,000.00" for money in, "-₹80.00" for money out, no sign when the direction is not known.
export function signedAmountLabel(transaction: WalletTransaction): string {
  const direction = txDirection(transaction.type);
  const sign = direction === 'credit' ? '+' : direction === 'debit' ? '-' : '';
  return `${sign}${formatRupees(transaction.amount_paise)}`;
}

export function amountTone(transaction: WalletTransaction): Tone {
  return txDirection(transaction.type) === 'credit' ? 'success' : 'neutral';
}

// ─── Filters ────────────────────────────────────────────────────────────────

export type WalletTxFilter = 'all' | 'topups' | 'bookings' | 'refunds' | 'admin';

export const WALLET_FILTER_LABEL: Readonly<Record<WalletTxFilter, string>> = {
  all: 'All',
  topups: 'Top-ups',
  bookings: 'Bookings',
  refunds: 'Refunds & cashback',
  admin: 'Admin',
};

const FILTER_ORDER: readonly WalletTxFilter[] = ['all', 'topups', 'bookings', 'refunds', 'admin'];

const FILTER_TYPES: Readonly<Record<Exclude<WalletTxFilter, 'all'>, readonly string[]>> = {
  topups: ['credit_topup'],
  bookings: ['debit_booking', 'debit_booking_due'],
  refunds: ['credit_refund', 'credit_cashback'],
  admin: ['credit_admin', 'debit_admin'],
};

export function matchesFilter(type: string, filter: WalletTxFilter): boolean {
  if (filter === 'all') return true;
  return FILTER_TYPES[filter].includes(type);
}

export function filterTransactions(rows: readonly WalletTransaction[], filter: WalletTxFilter): WalletTransaction[] {
  return rows.filter((row) => matchesFilter(row.type, filter));
}

export interface WalletTxChip {
  value: WalletTxFilter;
  label: string;
  count?: number;
}

// Counts only appear once every row is loaded; a count of a partial list would mislead.
export function buildWalletTxChips(rows: readonly WalletTransaction[], allLoaded: boolean): WalletTxChip[] {
  return FILTER_ORDER.map((value): WalletTxChip => {
    const label = WALLET_FILTER_LABEL[value];
    return allLoaded ? { value, label, count: filterTransactions(rows, value).length } : { value, label };
  });
}

// ─── Paging ─────────────────────────────────────────────────────────────────

// Adds a newly loaded page after the rows already on screen, skipping any row already there.
export function mergeTransactions(
  existing: readonly WalletTransaction[],
  incoming: readonly WalletTransaction[],
): WalletTransaction[] {
  const seen = new Set(existing.map((row) => row.id));
  const merged = [...existing];
  for (const row of incoming) {
    if (seen.has(row.id)) continue;
    seen.add(row.id);
    merged.push(row);
  }
  return merged;
}

export function hasMoreTransactions(loadedCount: number, total: number): boolean {
  return loadedCount < total;
}

export interface LedgerSummary {
  addedPaise: number;
  spentPaise: number;
}

// Money in and money out over the whole ledger. Null unless every row is loaded and
// every row's direction is known, so a partial or guessed total is never shown.
export function summarizeLedger(rows: readonly WalletTransaction[], total: number): LedgerSummary | null {
  if (rows.length < total) return null;
  let addedPaise = 0;
  let spentPaise = 0;
  for (const row of rows) {
    const direction = txDirection(row.type);
    if (direction === 'credit') addedPaise += row.amount_paise;
    else if (direction === 'debit') spentPaise += row.amount_paise;
    else return null;
  }
  return { addedPaise, spentPaise };
}

export function transactionCountLabel(loadedCount: number, total: number): string {
  if (total === 0) return 'No transactions yet';
  if (loadedCount < total) return `Showing ${formatNumber(loadedCount)} of ${formatNumber(total)}`;
  if (total === 1) return '1 transaction';
  return `${formatNumber(total)} transactions`;
}
