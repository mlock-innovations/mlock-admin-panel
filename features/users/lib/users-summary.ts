// ─── Users summary cards ──────────────────────────────────────────────────────
// Pure logic for the cards at the top of the Users page: turns the totals from
// the backend into the text, value and colour of each card. The screen
// component adds the icons. No React, no network, so it can be tested directly.

import type { Tone } from '../../../components/shared/tone';
import { percentOf } from '../../../lib/percent';
import { formatRupees } from '../../../utils/formatters';

/** The totals returned by GET /admin-panel/users/summary. */
export interface UsersSummary {
  total: number;
  active: number;
  suspended: number;
  newThisWeek: number;
  incompleteSignups: number;
  walletHeldPaise: number;
  walletHolders: number;
}

export type UserStatKey = 'total' | 'active' | 'suspended' | 'wallet' | 'incomplete';

export interface UserStat {
  key: UserStatKey;
  label: string;
  value: string;
  caption: string;
  tone: Tone;
}

function share(part: number, total: number): number {
  return total === 0 ? 0 : percentOf(part, total);
}

export function buildUserStats(summary: UsersSummary): UserStat[] {
  const { total, active, suspended, newThisWeek, incompleteSignups, walletHeldPaise, walletHolders } = summary;

  return [
    {
      key: 'total',
      label: 'Total users',
      value: String(total),
      caption: newThisWeek > 0 ? `${newThisWeek} joined this week` : 'None joined this week',
      tone: 'info',
    },
    {
      key: 'active',
      label: 'Active',
      value: String(active),
      caption: `${share(active, total)}% of all users`,
      tone: 'success',
    },
    {
      key: 'suspended',
      label: 'Suspended',
      value: String(suspended),
      caption: `${share(suspended, total)}% of all users`,
      tone: suspended > 0 ? 'danger' : 'success',
    },
    {
      key: 'wallet',
      label: 'Wallet balance held',
      value: formatRupees(walletHeldPaise),
      caption: `${walletHolders} ${walletHolders === 1 ? 'user holds' : 'users hold'} a balance`,
      tone: 'info',
    },
    {
      key: 'incomplete',
      label: 'No name set',
      value: String(incompleteSignups),
      caption: 'Never finished their profile',
      tone: incompleteSignups > 0 ? 'warning' : 'success',
    },
  ];
}
