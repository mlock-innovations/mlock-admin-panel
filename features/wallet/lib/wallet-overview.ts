import { percentOf } from '../../../lib/percent';
import type { Tone } from '../../../components/shared/tone';
import { formatDateOnly, formatNumber, formatRupees, formatShortId } from '../../../utils/formatters';
import type { WalletTransaction } from './wallet-transactions';

// The most a wallet can hold: 2,000 rupees. The database enforces the same limit.
export const WALLET_CAP_PAISE = 200000;

export type WalletStatKey = 'balance' | 'outstanding' | 'transactions' | 'status';

export interface WalletStat {
  key: WalletStatKey;
  label: string;
  value: string;
  caption: string;
  tone: Tone;
}

export interface WalletStatsInput {
  wallet: { balance_paise: number; is_locked: boolean; locked_reason: string | null };
  /** Number of transactions that exist, as reported by the server. */
  total: number;
  /** Every transaction loaded so far, newest first, before any type filter is applied. */
  transactions: readonly WalletTransaction[];
  /** Total of pending outstanding charges, or null when it could not be loaded. */
  pendingDuesPaise: number | null;
}

export function buildWalletStats(input: WalletStatsInput): WalletStat[] {
  const { wallet, total, transactions, pendingDuesPaise } = input;

  const balanceTone: Tone =
    wallet.balance_paise >= WALLET_CAP_PAISE ? 'warning' : wallet.balance_paise === 0 ? 'neutral' : 'success';

  const outstanding: WalletStat =
    pendingDuesPaise === null
      ? { key: 'outstanding', label: 'Outstanding charges', value: '—', caption: 'Not available', tone: 'neutral' }
      : pendingDuesPaise > 0
        ? {
            key: 'outstanding',
            label: 'Outstanding charges',
            value: formatRupees(pendingDuesPaise),
            caption: 'Blocks new bookings',
            tone: 'warning',
          }
        : {
            key: 'outstanding',
            label: 'Outstanding charges',
            value: formatRupees(0),
            caption: 'Nothing pending',
            tone: 'success',
          };

  const newest = transactions[0];
  const activityCaption =
    total === 0 ? 'No activity yet' : newest !== undefined ? `Last on ${formatDateOnly(newest.created_at)}` : 'All time';

  return [
    {
      key: 'balance',
      label: 'Balance',
      value: formatRupees(wallet.balance_paise),
      caption: `${percentOf(wallet.balance_paise, WALLET_CAP_PAISE)}% of ${formatRupees(WALLET_CAP_PAISE)} limit`,
      tone: balanceTone,
    },
    outstanding,
    {
      key: 'transactions',
      label: 'Transactions',
      value: formatNumber(total),
      caption: activityCaption,
      tone: 'info',
    },
    {
      key: 'status',
      label: 'Wallet status',
      value: wallet.is_locked ? 'Locked' : 'Active',
      caption: wallet.is_locked ? (wallet.locked_reason ?? 'No reason recorded') : 'Working normally',
      tone: wallet.is_locked ? 'danger' : 'success',
    },
  ];
}

// The wallet query joins the users table, so the name can be missing.
export function walletOwnerName(name: string | null | undefined): string {
  const trimmed = (name ?? '').trim();
  return trimmed === '' ? 'Unnamed user' : trimmed;
}

// "+919999999999 · F3C13246": the phone number, then the short user id.
export function walletOwnerDetail(phone: string | null | undefined, userId: string): string {
  const shortId = formatShortId(userId);
  const trimmedPhone = (phone ?? '').trim();
  return trimmedPhone === '' ? shortId : `${trimmedPhone} · ${shortId}`;
}
