// ─── Coupon rules wording ─────────────────────────────────────────────────────
// The sentences that describe what a coupon does: minimum booking, uses per
// customer, total limit and dates. One place, so the Create preview and the
// coupon details card always read the same. No React, no network, so it can be
// tested directly.

import { formatDateOnly, formatRupees, formatRupeesShort } from '../../../utils/formatters';
import type { CouponUsageResponse } from '../types/coupon.types';
import { couponStatus, discountLabel, type CouponStatus } from './coupon-list';

/** The rules of a coupon in plain numbers. Dates can be anything `new Date()` reads, or null when not set. */
export interface CouponRules {
  minBookingPaise: number;
  maxUsesPerUser: number;
  /** Null means no total limit. */
  maxUses: number | null;
  validFrom: string | null;
  validUntil: string | null;
}

/** "₹250" for whole rupees, "₹99.50" when there are paise. */
export function rupeesText(paise: number): string {
  return paise % 100 === 0 ? formatRupeesShort(paise) : formatRupees(paise);
}

function isReadableDate(text: string | null): text is string {
  return text !== null && text !== '' && !Number.isNaN(new Date(text).getTime());
}

/** Three or four short lines: minimum booking, uses per customer, total limit and, when there is a start date, the dates. */
export function describeCouponRules(rules: CouponRules): string[] {
  const lines = [
    rules.minBookingPaise > 0 ? `Bookings of ${rupeesText(rules.minBookingPaise)} or more` : 'No minimum booking',
    rules.maxUsesPerUser > 1 ? `Up to ${rules.maxUsesPerUser} uses per customer` : 'Once per customer',
    rules.maxUses !== null ? `First ${rules.maxUses} uses only` : 'No total limit',
  ];

  if (isReadableDate(rules.validFrom)) {
    const from = formatDateOnly(rules.validFrom);
    lines.push(isReadableDate(rules.validUntil) ? `Valid ${from} to ${formatDateOnly(rules.validUntil)}` : `Valid from ${from}, no end date`);
  }

  return lines;
}

/** The coupon as the usage endpoint returns it. */
export type CouponInfo = CouponUsageResponse['coupon'];

export interface CouponDetails {
  headline: string;
  status: CouponStatus;
  rules: string[];
  description: string | null;
  created: string;
}

/** Everything the coupon details card shows. */
export function describeCoupon(coupon: CouponInfo, now: Date): CouponDetails {
  const description = coupon.description?.trim() ?? '';
  return {
    headline: discountLabel(coupon),
    status: couponStatus(coupon, now),
    rules: describeCouponRules({
      minBookingPaise: coupon.min_booking_paise,
      maxUsesPerUser: coupon.max_uses_per_user,
      maxUses: coupon.max_uses,
      validFrom: coupon.valid_from,
      validUntil: coupon.valid_until,
    }),
    description: description === '' ? null : description,
    created: `Created ${formatDateOnly(coupon.created_at)}`,
  };
}
