'use client';

import { useMemo } from 'react';
import { CalendarClock, IndianRupee, Tag, Ticket, type LucideIcon } from 'lucide-react';
import StatStrip, { type StatItem } from '@/components/shared/StatStrip';
import { Skeleton } from '@/components/ui/skeleton';
import { buildCouponStats, type CouponStatKey } from '../lib/coupon-list';
import type { Coupon } from '../types/coupon.types';

const ICONS: Record<CouponStatKey, LucideIcon> = {
  activeCoupons: Tag,
  redemptions: Ticket,
  discountGiven: IndianRupee,
  endingSoon: CalendarClock,
};

interface CouponsSummaryCardsProps {
  coupons: Coupon[];
  /** The moment the list was loaded. */
  now: Date;
  loading: boolean;
}

// The four cards above the table. They are worked out from the list already loaded,
// so they always agree with the rows below.
export function CouponsSummaryCards({ coupons, now, loading }: CouponsSummaryCardsProps) {
  const items = useMemo<StatItem[]>(
    () =>
      buildCouponStats(coupons, now).map((stat) => ({
        key: stat.key,
        label: stat.label,
        value: stat.value,
        caption: stat.caption,
        icon: ICONS[stat.key],
        tone: stat.tone,
      })),
    [coupons, now],
  );

  if (loading) return <Skeleton className="mb-6 h-[116px] w-full rounded-2xl" />;
  return (
    <div className="mb-6">
      <StatStrip items={items} columns={4} />
    </div>
  );
}
