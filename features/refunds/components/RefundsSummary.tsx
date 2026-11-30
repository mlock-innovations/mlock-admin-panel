'use client';

import { useMemo } from 'react';
import { AlertTriangle, Clock, Receipt, RotateCcw, type LucideIcon } from 'lucide-react';
import StatStrip, { type StatItem } from '@/components/shared/StatStrip';
import { Skeleton } from '@/components/ui/skeleton';
import { buildRefundStats, type RefundStatKey, type RefundSummaryTotals } from '../lib/refund-summary';

const ICONS: Record<RefundStatKey, LucideIcon> = {
  pending: Clock,
  processed: RotateCcw,
  failed: AlertTriangle,
  all: Receipt,
};

interface RefundsSummaryProps {
  totals: RefundSummaryTotals | null;
  loading: boolean;
}

// The four cells above the refunds list. If the totals could not be loaded the cells are
// simply left out, so the list below keeps working.
export function RefundsSummary({ totals, loading }: RefundsSummaryProps) {
  const items = useMemo<StatItem[]>(
    () => (totals ? buildRefundStats(totals).map((stat) => ({ ...stat, icon: ICONS[stat.key] })) : []),
    [totals],
  );

  if (loading) return <Skeleton className="mb-6 h-[116px] w-full rounded-2xl" />;
  if (!totals) return null;
  return (
    <div className="mb-6">
      <StatStrip items={items} columns={4} />
    </div>
  );
}
