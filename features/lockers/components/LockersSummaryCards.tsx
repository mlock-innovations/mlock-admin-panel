'use client';

import { useMemo } from 'react';
import { DoorOpen, Lock, LockOpen, Package, Wrench, type LucideIcon } from 'lucide-react';
import StatStrip, { type StatItem } from '@/components/shared/StatStrip';
import { Skeleton } from '@/components/ui/skeleton';
import { buildLockerStats, type LockerStatKey, type StatLocker } from '../lib/locker-summary';

const ICONS: Record<LockerStatKey, LucideIcon> = {
  total: Lock,
  available: LockOpen,
  occupied: Package,
  unavailable: Wrench,
  doorOpen: DoorOpen,
};

interface LockersSummaryCardsProps {
  lockers: ReadonlyArray<StatLocker>;
  loading: boolean;
}

// The five cards above the locker grid. They describe the selected station and
// are worked out from the lockers already loaded, so they always match the grid.
export function LockersSummaryCards({ lockers, loading }: LockersSummaryCardsProps) {
  const items = useMemo<StatItem[]>(
    () =>
      buildLockerStats(lockers).map((stat) => ({
        key: stat.key,
        label: stat.label,
        value: stat.value,
        caption: stat.caption,
        icon: ICONS[stat.key],
        tone: stat.tone,
      })),
    [lockers],
  );

  if (loading) return <Skeleton className="mb-6 h-[116px] w-full rounded-2xl" />;
  return (
    <div className="mb-6">
      <StatStrip items={items} />
    </div>
  );
}
