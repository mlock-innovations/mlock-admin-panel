'use client';

import { useMemo } from 'react';
import { Activity, Lock, MapPin, Power, Wrench } from 'lucide-react';
import StatStrip, { type StatItem } from '@/components/shared/StatStrip';
import { Skeleton } from '@/components/ui/skeleton';
import { percentOf } from '@/lib/percent';
import { summarizeStations } from '../lib/stations-summary';
import type { Station } from '../types/station.types';

interface StationsSummaryProps {
  stations: Station[];
  loading: boolean;
}

export function StationsSummary({ stations, loading }: StationsSummaryProps) {
  const summary = useMemo(() => summarizeStations(stations), [stations]);

  if (loading) return <Skeleton className="h-[116px] w-full rounded-2xl" />;

  const items: StatItem[] = [
    {
      key: 'total',
      label: 'Total stations',
      value: String(summary.total),
      caption: `Across ${summary.cityCount} ${summary.cityCount === 1 ? 'city' : 'cities'}`,
      icon: MapPin,
      tone: 'info',
    },
    {
      key: 'active',
      label: 'Active',
      value: String(summary.active),
      caption: `${percentOf(summary.active, summary.total)}% of all stations`,
      icon: Power,
      tone: 'success',
    },
    {
      key: 'maintenance',
      label: 'In maintenance',
      value: String(summary.maintenance),
      caption: `${percentOf(summary.maintenance, summary.total)}% of all stations`,
      icon: Wrench,
      tone: 'warning',
    },
    {
      key: 'lockers',
      label: 'Lockers in use',
      value: `${summary.lockersOccupied}/${summary.lockersTotal}`,
      caption: `${summary.lockersPercent}% occupied`,
      icon: Lock,
      tone: 'info',
    },
    {
      key: 'attention',
      label: 'Needs attention',
      value: String(summary.needsAttention),
      caption: 'Active, but not reporting',
      icon: Activity,
      tone: summary.needsAttention > 0 ? 'danger' : 'success',
    },
  ];

  return <StatStrip items={items} />;
}
