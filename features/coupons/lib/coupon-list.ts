// ─── Coupons list logic ───────────────────────────────────────────────────────
// Pure rules for the Coupons page: what state a coupon is in, how the list is
// filtered and searched, the filter chips, and the cards at the top. The screen
// components add the icons and the layout. No React, no network, so it can be
// tested directly.

import type { Tone } from '../../../components/shared/tone';
import { percentOf } from '../../../lib/percent';
import { formatNumber, formatRupeesShort } from '../../../utils/formatters';
import type { Coupon } from '../types/coupon.types';

export type CouponStatus = 'active' | 'scheduled' | 'used_up' | 'expired' | 'inactive';
/** '' means "all coupons". */
export type CouponStatusFilter = '' | CouponStatus;

export const COUPON_STATUS_LABEL: Record<CouponStatus, string> = {
  active: 'Active',
  scheduled: 'Scheduled',
  used_up: 'Used up',
  expired: 'Expired',
  inactive: 'Inactive',
};

export const COUPON_STATUS_TONE: Record<CouponStatus, Tone> = {
  active: 'success',
  scheduled: 'info',
  used_up: 'warning',
  expired: 'danger',
  inactive: 'neutral',
};

const EXPIRING_SOON_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * The state a customer would meet. Checked in this order: expired, switched off,
 * not started yet, every use taken, otherwise active. "Expired" comes before
 * "switched off" because that is what the table has always shown.
 */
export function couponStatus(
  coupon: Pick<Coupon, 'is_active' | 'valid_from' | 'valid_until' | 'max_uses' | 'current_uses'>,
  now: Date,
): CouponStatus {
  const time = now.getTime();
  if (coupon.valid_until !== null && new Date(coupon.valid_until).getTime() < time) return 'expired';
  if (!coupon.is_active) return 'inactive';
  if (new Date(coupon.valid_from).getTime() > time) return 'scheduled';
  if (coupon.max_uses !== null && coupon.current_uses >= coupon.max_uses) return 'used_up';
  return 'active';
}

export interface CouponFilters {
  status: CouponStatusFilter;
  query: string;
}

/** Keeps the coupons that match the chosen status and whose code or description contains the search text. */
export function filterCoupons(coupons: readonly Coupon[], filters: CouponFilters, now: Date): Coupon[] {
  const query = filters.query.trim().toLowerCase();
  return coupons.filter((coupon) => {
    if (filters.status !== '' && couponStatus(coupon, now) !== filters.status) return false;
    if (query === '') return true;
    return coupon.code.toLowerCase().includes(query) || (coupon.description ?? '').toLowerCase().includes(query);
  });
}

export interface CouponStatusCounts {
  all: number;
  active: number;
  scheduled: number;
  used_up: number;
  expired: number;
  inactive: number;
}

export function countByStatus(coupons: readonly Coupon[], now: Date): CouponStatusCounts {
  const counts: CouponStatusCounts = { all: coupons.length, active: 0, scheduled: 0, used_up: 0, expired: 0, inactive: 0 };
  for (const coupon of coupons) counts[couponStatus(coupon, now)] += 1;
  return counts;
}

export interface CouponChip {
  value: CouponStatusFilter;
  label: string;
  count: number;
  tone?: Tone;
}

/** All, Active, Expired and Inactive always show. Scheduled and Used up appear only when a coupon has that state. */
export function buildCouponChips(counts: CouponStatusCounts): CouponChip[] {
  const chip = (status: CouponStatus): CouponChip => ({
    value: status,
    label: COUPON_STATUS_LABEL[status],
    count: counts[status],
    tone: COUPON_STATUS_TONE[status],
  });

  const chips: CouponChip[] = [{ value: '', label: 'All', count: counts.all }, chip('active')];
  if (counts.scheduled > 0) chips.push(chip('scheduled'));
  if (counts.used_up > 0) chips.push(chip('used_up'));
  chips.push(chip('expired'), chip('inactive'));
  return chips;
}

/** "3 / 10", or "3 / no limit" when the coupon has no total cap. */
export function usageLabel(coupon: Coupon): string {
  return `${coupon.current_uses} / ${coupon.max_uses ?? 'no limit'}`;
}

/** How much of the total cap is taken (0 to 100), or null when there is no cap. */
export function usagePercent(coupon: Coupon): number | null {
  if (coupon.max_uses === null) return null;
  return percentOf(coupon.current_uses, coupon.max_uses);
}

/** "₹50 off", "10% off" or "10% off (max ₹100)". A flat amount is stored in paise. */
export function discountLabel(coupon: Pick<Coupon, 'discount_type' | 'discount_value' | 'max_discount_paise'>): string {
  if (coupon.discount_type === 'percentage') {
    const base = `${coupon.discount_value}% off`;
    return coupon.max_discount_paise ? `${base} (max ${formatRupeesShort(coupon.max_discount_paise)})` : base;
  }
  return `${formatRupeesShort(coupon.discount_value)} off`;
}

export type CouponStatKey = 'activeCoupons' | 'redemptions' | 'discountGiven' | 'endingSoon';

export interface CouponStat {
  key: CouponStatKey;
  label: string;
  value: string;
  caption: string;
  tone: Tone;
}

export function buildCouponStats(coupons: readonly Coupon[], now: Date): CouponStat[] {
  const counts = countByStatus(coupons, now);
  const redemptions = coupons.reduce((sum, coupon) => sum + coupon.current_uses, 0);
  const givenPaise = coupons.reduce((sum, coupon) => sum + coupon.total_discount_paise, 0);

  const time = now.getTime();
  const soonLimit = time + EXPIRING_SOON_DAYS * DAY_MS;
  const endingSoon = coupons.filter((coupon) => {
    if (coupon.valid_until === null || couponStatus(coupon, now) !== 'active') return false;
    const end = new Date(coupon.valid_until).getTime();
    return end > time && end <= soonLimit;
  }).length;

  return [
    {
      key: 'activeCoupons',
      label: 'Active coupons',
      value: formatNumber(counts.active),
      caption: counts.all === 0 ? 'No coupons yet' : `${formatNumber(counts.all)} in total`,
      tone: counts.active > 0 ? 'success' : 'neutral',
    },
    {
      key: 'redemptions',
      label: 'Redemptions',
      value: formatNumber(redemptions),
      caption: redemptions > 0 ? 'Across all coupons' : 'Not used yet',
      tone: 'info',
    },
    {
      key: 'discountGiven',
      label: 'Discount given',
      value: formatRupeesShort(givenPaise),
      caption: givenPaise > 0 ? 'Taken off bookings' : 'Nothing given yet',
      tone: givenPaise > 0 ? 'success' : 'neutral',
    },
    {
      key: 'endingSoon',
      label: `Ending within ${EXPIRING_SOON_DAYS} days`,
      value: formatNumber(endingSoon),
      caption: endingSoon > 0 ? 'Active coupons about to end' : 'None ending soon',
      tone: endingSoon > 0 ? 'warning' : 'neutral',
    },
  ];
}
