import type { Tone } from '../../../components/shared/tone';
import { percentOf } from '../../../lib/percent';
import { formatNumber, formatRupees } from '../../../utils/formatters';
import type { UsersSummary } from '../../users/lib/users-summary';
import { WALLET_CAP_PAISE } from './wallet-overview';

export type WalletsListStatKey = 'held' | 'holders' | 'average' | 'limit';

export interface WalletsListStat {
  key: WalletsListStatKey;
  label: string;
  value: string;
  caption: string;
  tone: Tone;
}

// The cells at the top of the Wallet list. Every number comes from the users summary the server already
// computes, so nothing here is estimated from the page of customers on screen.
export function buildWalletsListStats(summary: UsersSummary): WalletsListStat[] {
  const { total, walletHeldPaise, walletHolders } = summary;
  const hasHolders = walletHolders > 0;
  const shareOfCustomers = total <= 0 ? 0 : percentOf(walletHolders, total);
  // Whole paise. Money is never a fraction of a paisa.
  const averagePaise = hasHolders ? Math.round(walletHeldPaise / walletHolders) : 0;

  return [
    {
      key: 'held',
      label: 'Balance held',
      value: formatRupees(walletHeldPaise),
      caption: `${formatNumber(walletHolders)} ${walletHolders === 1 ? 'customer holds' : 'customers hold'} a balance`,
      tone: walletHeldPaise > 0 ? 'info' : 'neutral',
    },
    {
      key: 'holders',
      label: 'Customers with a balance',
      value: formatNumber(walletHolders),
      caption: `${shareOfCustomers}% of all customers`,
      tone: 'info',
    },
    {
      key: 'average',
      label: 'Average balance',
      value: hasHolders ? formatRupees(averagePaise) : '—',
      caption: hasHolders ? 'per customer holding a balance' : 'No balances yet',
      tone: 'neutral',
    },
    {
      key: 'limit',
      label: 'Wallet limit',
      value: formatRupees(WALLET_CAP_PAISE),
      caption: 'Most a wallet can hold',
      tone: 'neutral',
    },
  ];
}
