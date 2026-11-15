// ─── Coupon usage logic ───────────────────────────────────────────────────────
// Pure rules for the "Coupon usage" side panel: the four cards at the top, how a
// customer's uses are written against their limit, and how pages of redemptions
// are joined together. The screen component adds the icons and the layout.
// No React, no network, so it can be tested directly.

import type { Tone } from '../../../components/shared/tone';
import { formatNumber, formatRupees, formatShortId } from '../../../utils/formatters';
import type { CouponUsageResponse, CouponUsageRow } from '../types/coupon.types';

export type UsageStatKey = 'uses' | 'uniqueUsers' | 'discountGiven' | 'usesLeft';

export interface UsageStat {
  key: UsageStatKey;
  label: string;
  value: string;
  caption: string;
  tone: Tone;
}

export function buildUsageStats(data: CouponUsageResponse): UsageStat[] {
  const { coupon, summary } = data;
  const maxUses = coupon.max_uses;
  const usedUp = maxUses !== null && coupon.current_uses >= maxUses;
  const usesLeft = maxUses === null ? null : Math.max(0, maxUses - coupon.current_uses);

  return [
    {
      key: 'uses',
      label: 'Uses',
      value: maxUses !== null ? `${formatNumber(coupon.current_uses)} / ${formatNumber(maxUses)}` : formatNumber(coupon.current_uses),
      caption: maxUses !== null ? 'of total limit' : 'no total limit',
      tone: usedUp ? 'warning' : 'info',
    },
    {
      key: 'uniqueUsers',
      label: 'Unique users',
      value: formatNumber(summary.unique_users),
      caption: summary.unique_users === 0 ? 'Nobody yet' : 'Different customers',
      tone: 'info',
    },
    {
      key: 'discountGiven',
      label: 'Discount given',
      value: formatRupees(summary.total_discount_paise),
      caption: summary.total_discount_paise > 0 ? 'Taken off bookings' : 'Nothing given yet',
      tone: summary.total_discount_paise > 0 ? 'success' : 'neutral',
    },
    {
      key: 'usesLeft',
      label: 'Uses left',
      value: usesLeft === null ? 'Unlimited' : formatNumber(usesLeft),
      caption: maxUses === null ? 'No total limit' : `${formatNumber(maxUses)} in total`,
      tone: usesLeft === 0 ? 'warning' : 'neutral',
    },
  ];
}

/** Adds the next page of redemptions, skipping any row already on screen (new ones can arrive while paging). */
export function mergeUsageRows(existing: readonly CouponUsageRow[], incoming: readonly CouponUsageRow[]): CouponUsageRow[] {
  const seen = new Set(existing.map((row) => row.id));
  return [...existing, ...incoming.filter((row) => !seen.has(row.id))];
}

/** True when this customer has used the coupon as many times as they are allowed. */
export function isAtUserLimit(row: CouponUsageRow, perUserLimit: number): boolean {
  return row.user_use_count >= perUserLimit;
}

/** "2 / 3": the customer's uses against their limit. */
export function userUseLabel(row: CouponUsageRow, perUserLimit: number): string {
  return `${row.user_use_count} / ${perUserLimit}`;
}

export function usageUserName(row: CouponUsageRow): string {
  return row.full_name ?? 'Unnamed user';
}

/** Phone number and the short customer id, e.g. "+919999999999 · F3C13246". */
export function usageUserDetail(row: CouponUsageRow): string {
  return `${row.phone_number ?? 'No phone'} · ${formatShortId(row.user_id)}`;
}

/** True while fewer redemptions are loaded than exist. */
export function hasMoreUsage(loaded: number, total: number): boolean {
  return loaded < total;
}
