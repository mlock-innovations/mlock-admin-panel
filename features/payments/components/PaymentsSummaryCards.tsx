'use client';

import { useMemo } from 'react';
import { CalendarDays, CircleX, IndianRupee, Receipt, Wallet, type LucideIcon } from 'lucide-react';
import StatStrip, { type StatItem } from '@/components/shared/StatStrip';
import { Skeleton } from '@/components/ui/skeleton';
import { buildPaymentStats, type PaymentStatKey, type PaymentsSummary } from '../lib/payments-summary';

const ICONS: Record<PaymentStatKey, LucideIcon> = {
  net: IndianRupee,
  today: CalendarDays,
  bookings: Receipt,
  topups: Wallet,
  failed: CircleX,
};

interface PaymentsSummaryCardsProps {
  summary: PaymentsSummary | null;
  loading: boolean;
}

// The five cards above the Payments table. If the totals could not be loaded the
// cards are simply left out, so the list below keeps working.
export function PaymentsSummaryCards({ summary, loading }: PaymentsSummaryCardsProps) {
  const items = useMemo<StatItem[]>(
    () =>
      summary
        ? buildPaymentStats(summary).map((stat) => ({
            key: stat.key,
            label: stat.label,
            value: stat.value,
            caption: stat.caption,
            icon: ICONS[stat.key],
            tone: stat.tone,
          }))
        : [],
    [summary],
  );

  if (loading) return <Skeleton className="mb-6 h-[116px] w-full rounded-2xl" />;
  if (!summary) return null;
  return (
    <div className="mb-6">
      <StatStrip items={items} />
    </div>
  );
}
