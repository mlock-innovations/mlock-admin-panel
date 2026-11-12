'use client';

import { useState } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import EmptyState from '@/components/shared/EmptyState';
import ErrorBanner from '@/components/shared/ErrorBanner';
import SegmentedControl, { type SegmentOption } from '@/components/shared/SegmentedControl';
import { Skeleton } from '@/components/ui/skeleton';
import ChartCard from '@/features/revenue/components/ChartCard';
import TooltipCard from '@/features/revenue/components/TooltipCard';
import { COLORS } from '@/utils/constants';
import { formatNumber } from '@/utils/formatters';
import { bucketLabel, bucketTitle, type UsageInterval } from '../lib/analytics-view';
import type { ActiveUserBucket } from '../types/analytics.types';

type View = 'chart' | 'table';

const INTERVAL_OPTIONS: readonly SegmentOption<UsageInterval>[] = [
  { value: 'day', label: 'Daily' },
  { value: 'week', label: 'Weekly' },
  { value: 'month', label: 'Monthly' },
];
const VIEW_OPTIONS: readonly SegmentOption<View>[] = [
  { value: 'chart', label: 'Chart' },
  { value: 'table', label: 'Table' },
];
const AXIS_TICK = { fill: COLORS.textFaint, fontSize: 11 };

interface UsersTooltipProps {
  interval: UsageInterval;
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: unknown }>;
}

function UsersTooltip({ interval, active, payload }: UsersTooltipProps) {
  const datum = payload?.[0]?.payload as ActiveUserBucket | undefined;
  if (!active || !datum) return null;
  return <TooltipCard title={bucketTitle(datum.bucket, interval)} rows={[{ label: 'Active users', value: formatNumber(datum.active_users), color: COLORS.accent }]} />;
}

interface ActiveUsersCardProps {
  buckets: ActiveUserBucket[];
  interval: UsageInterval;
  onIntervalChange: (interval: UsageInterval) => void;
  loading: boolean;
  error: string;
}

export function ActiveUsersCard({ buckets, interval, onIntervalChange, loading, error }: ActiveUsersCardProps) {
  const [view, setView] = useState<View>('chart');

  return (
    <ChartCard
      title="Active users"
      subtitle={`Customers who used the app at least once in each ${interval}.`}
      actions={
        <>
          <SegmentedControl value={interval} onChange={onIntervalChange} options={INTERVAL_OPTIONS} ariaLabel="Group active users by" />
          <SegmentedControl value={view} onChange={setView} options={VIEW_OPTIONS} ariaLabel="Chart or table, active users" />
        </>
      }
    >
      {error ? <ErrorBanner message={error} /> : null}
      {loading ? (
        <Skeleton className="h-72 w-full" />
      ) : buckets.length === 0 ? (
        <EmptyState title="No usage yet" description="Active users appear here once customers start using the app." />
      ) : view === 'table' ? (
        <div style={{ maxHeight: 360, overflow: 'auto' }}>
          <table className="w-full text-sm">
            <caption className="sr-only">Active users</caption>
            <thead>
              <tr className="border-b border-border text-left text-xs text-muted-foreground">
                <th className="py-2 pr-4 font-medium">Period</th>
                <th className="py-2 text-right font-medium">Active users</th>
              </tr>
            </thead>
            <tbody>
              {[...buckets].reverse().map((bucket) => (
                <tr key={bucket.bucket} className="border-b border-border/60">
                  <td className="py-2 pr-4 text-foreground">{bucketTitle(bucket.bucket, interval)}</td>
                  <td className="py-2 text-right tabular-nums text-foreground">{formatNumber(bucket.active_users)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={{ height: 288, width: '100%' }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={buckets} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke={COLORS.borderFaint} />
              <XAxis
                dataKey="bucket"
                tickLine={false}
                axisLine={{ stroke: COLORS.border }}
                tick={AXIS_TICK}
                minTickGap={28}
                tickFormatter={(value: string) => bucketLabel(value, interval)}
              />
              <YAxis width={40} tickLine={false} axisLine={false} tick={AXIS_TICK} allowDecimals={false} />
              <Tooltip content={<UsersTooltip interval={interval} />} cursor={{ stroke: COLORS.borderStrong }} />
              <Line
                type="linear"
                dataKey="active_users"
                stroke={COLORS.accent}
                strokeWidth={2}
                dot={buckets.length <= 14 ? { r: 4, fill: COLORS.accent, stroke: COLORS.card, strokeWidth: 2 } : false}
                activeDot={{ r: 5, fill: COLORS.accent, stroke: COLORS.card, strokeWidth: 2 }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  );
}
