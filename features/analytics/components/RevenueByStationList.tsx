'use client';

import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import EmptyState from '@/components/shared/EmptyState';
import ErrorBanner from '@/components/shared/ErrorBanner';
import { Skeleton } from '@/components/ui/skeleton';
import ChartCard from '@/features/revenue/components/ChartCard';
import TooltipCard from '@/features/revenue/components/TooltipCard';
import { COLORS } from '@/utils/constants';
import { formatNumber, formatRupees, formatRupeesShort } from '@/utils/formatters';
import { uniqueLabels } from '../lib/analytics-view';
import type { StationRevenue } from '../types/analytics.types';

const MAX_STATIONS_SHOWN = 10;
const AXIS_TICK = { fill: COLORS.textFaint, fontSize: 11 };

interface ChartRow {
  name: string;
  revenue: number;
  revenuePaise: number;
  paymentCount: number;
}

function shorten(text: string): string {
  return text.length > 32 ? `${text.slice(0, 31)}…` : text;
}

interface StationTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: unknown }>;
}

function StationTooltip({ active, payload }: StationTooltipProps) {
  const row = payload?.[0]?.payload as ChartRow | undefined;
  if (!active || !row) return null;
  return (
    <TooltipCard
      title={row.name}
      rows={[
        { label: 'Revenue', value: formatRupees(row.revenuePaise), color: COLORS.accent },
        { label: 'Payments', value: formatNumber(row.paymentCount), color: COLORS.textFaint },
      ]}
    />
  );
}

interface RevenueByStationListProps {
  stations: StationRevenue[];
  loading: boolean;
  error: string;
}

export function RevenueByStationList({ stations, loading, error }: RevenueByStationListProps) {
  const rows = useMemo<ChartRow[]>(() => {
    const names = uniqueLabels(stations.map((s) => ({ id: s.station_id, name: s.station_name })));
    return stations.slice(0, MAX_STATIONS_SHOWN).map((s, index) => ({
      name: names[index] ?? s.station_name,
      revenue: s.total_revenue_paise / 100,
      revenuePaise: s.total_revenue_paise,
      paymentCount: s.payment_count,
    }));
  }, [stations]);
  const hasRevenue = stations.some((s) => s.total_revenue_paise > 0);

  return (
    <ChartCard
      title="Revenue by station"
      subtitle={stations.length > MAX_STATIONS_SHOWN ? `Captured payments, last 30 days. Top ${MAX_STATIONS_SHOWN} of ${stations.length} stations.` : 'Captured payments, last 30 days.'}
    >
      {error ? <ErrorBanner message={error} /> : null}
      {loading ? (
        <Skeleton className="h-72 w-full" />
      ) : !hasRevenue ? (
        <EmptyState title="No revenue yet" description="Stations appear here once they take payments." />
      ) : (
        <div style={{ height: Math.max(rows.length * 36, 120) + 32, width: '100%' }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid horizontal={false} stroke={COLORS.borderFaint} />
              <XAxis type="number" tickLine={false} axisLine={false} tick={AXIS_TICK} tickFormatter={(value: number) => formatRupeesShort(value * 100)} />
              <YAxis type="category" dataKey="name" width={210} tickLine={false} axisLine={{ stroke: COLORS.border }} tick={AXIS_TICK} tickFormatter={shorten} interval={0} />
              <Tooltip content={<StationTooltip />} cursor={{ fill: COLORS.borderFaint, fillOpacity: 0.5 }} />
              <Bar dataKey="revenue" fill={COLORS.accent} radius={[0, 4, 4, 0]} maxBarSize={20} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  );
}
