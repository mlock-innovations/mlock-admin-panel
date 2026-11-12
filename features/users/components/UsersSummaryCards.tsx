'use client';

import { useMemo } from 'react';
import { UserCheck, UserMinus, UserX, Users, Wallet, type LucideIcon } from 'lucide-react';
import StatStrip, { type StatItem } from '@/components/shared/StatStrip';
import { Skeleton } from '@/components/ui/skeleton';
import { buildUserStats, type UserStatKey, type UsersSummary } from '../lib/users-summary';

const ICONS: Record<UserStatKey, LucideIcon> = {
  total: Users,
  active: UserCheck,
  suspended: UserX,
  wallet: Wallet,
  incomplete: UserMinus,
};

interface UsersSummaryCardsProps {
  summary: UsersSummary | null;
  loading: boolean;
}

// The five cards above the Users table. If the totals could not be loaded the
// cards are simply left out, so the list below keeps working.
export function UsersSummaryCards({ summary, loading }: UsersSummaryCardsProps) {
  const items = useMemo<StatItem[]>(
    () =>
      summary
        ? buildUserStats(summary).map((stat) => ({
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
