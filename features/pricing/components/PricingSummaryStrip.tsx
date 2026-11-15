'use client';

import { IndianRupee, MapPin, ShieldCheck, Tag } from 'lucide-react';
import StatStrip, { type StatItem } from '@/components/shared/StatStrip';
import { Skeleton } from '@/components/ui/skeleton';
import { percentOf } from '@/lib/percent';
import { formatPrice } from '../lib/pricing-matrix';
import type { PricingSummary } from '../lib/pricing-stats';

interface PricingSummaryStripProps {
  summary: PricingSummary;
  loading: boolean;
}

// Four numbers at the top of the page: what the defaults cost, how many stations just use them,
// how many have their own prices, and whether every size can be booked everywhere.
// Red appears only when a size really has no price somewhere.
export function PricingSummaryStrip({ summary, loading }: PricingSummaryStripProps) {
  if (loading) return <Skeleton className="h-[116px] w-full rounded-2xl" />;

  const { lowestPaise, highestPaise } = summary;
  const range =
    lowestPaise === null || highestPaise === null
      ? '—'
      : lowestPaise === highestPaise
        ? formatPrice(lowestPaise)
        : `${formatPrice(lowestPaise)} – ${formatPrice(highestPaise)}`;

  const items: StatItem[] = [
    {
      key: 'range',
      label: 'Default price range',
      value: range,
      caption: `per hour, ${summary.sizesWithDefault} of ${summary.sizeCount} sizes`,
      icon: IndianRupee,
      tone: 'info',
    },
    {
      key: 'default',
      label: 'On default pricing',
      value: `${summary.stationsOnDefault} of ${summary.stationCount}`,
      caption: `${percentOf(summary.stationsOnDefault, summary.stationCount)}% of stations`,
      icon: MapPin,
      tone: 'success',
    },
    {
      key: 'own',
      label: 'With own prices',
      value: String(summary.stationsWithOwn),
      caption: `${summary.ownPriceCount} ${summary.ownPriceCount === 1 ? 'price' : 'prices'} set per station`,
      icon: Tag,
      tone: 'warning',
    },
    {
      key: 'coverage',
      label: 'Sizes on sale',
      value: `${summary.sizesWithDefault} of ${summary.sizeCount}`,
      caption:
        summary.unsoldCount === 0
          ? 'Every size can be booked everywhere'
          : `${summary.unsoldCount} station ${summary.unsoldCount === 1 ? 'price is' : 'prices are'} missing`,
      icon: ShieldCheck,
      tone: summary.unsoldCount === 0 ? 'success' : 'danger',
    },
  ];

  return <StatStrip items={items} columns={4} />;
}
