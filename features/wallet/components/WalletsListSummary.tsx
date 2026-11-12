'use client';

import { useMemo } from 'react';
import { Coins, Gauge, Users, Wallet, type LucideIcon } from 'lucide-react';
import StatStrip, { type StatItem } from '@/components/shared/StatStrip';
import { Skeleton } from '@/components/ui/skeleton';
import type { UsersSummary } from '../../users/lib/users-summary';
import { buildWalletsListStats, type WalletsListStatKey } from '../lib/wallets-list-stats';

const ICONS: Record<WalletsListStatKey, LucideIcon> = {
  held: Wallet,
  holders: Users,
  average: Coins,
  limit: Gauge,
};

interface WalletsListSummaryProps {
  summary: UsersSummary | null;
  loading: boolean;
}

// The four cells above the customer list. If the totals could not be loaded the cells are
// simply left out, so the list below keeps working.
export function WalletsListSummary({ summary, loading }: WalletsListSummaryProps) {
  const items = useMemo<StatItem[]>(
    () => (summary ? buildWalletsListStats(summary).map((stat) => ({ ...stat, icon: ICONS[stat.key] })) : []),
    [summary],
  );

  if (loading) return <Skeleton className="mb-6 h-[116px] w-full rounded-2xl" />;
  if (!summary) return null;
  return (
    <div className="mb-6">
      <StatStrip items={items} columns={4} />
    </div>
  );
}
