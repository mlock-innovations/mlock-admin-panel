import EmptyState from '@/components/shared/EmptyState';
import ErrorBanner from '@/components/shared/ErrorBanner';
import { Skeleton } from '@/components/ui/skeleton';
import ChartCard from '@/features/revenue/components/ChartCard';
import { COLORS } from '@/utils/constants';
import { formatNumber } from '@/utils/formatters';
import { eventLabel, shareOf } from '../lib/analytics-view';
import type { EventTypeCount } from '../types/analytics.types';

const MAX_EVENTS_SHOWN = 10;

interface TopEventsCardProps {
  events: EventTypeCount[];
  loading: boolean;
  error: string;
}

// The most common things customers do in the app, with a bar scaled to the most common one.
export function TopEventsCard({ events, loading, error }: TopEventsCardProps) {
  const shown = events.slice(0, MAX_EVENTS_SHOWN);
  const total = events.reduce((sum, event) => sum + event.count, 0);
  const top = shown[0]?.count ?? 0;

  return (
    <ChartCard title="What customers do most" subtitle="The most common actions in the app, for the same period as the chart above.">
      {error ? <ErrorBanner message={error} /> : null}
      {loading ? (
        <Skeleton className="h-72 w-full" />
      ) : shown.length === 0 ? (
        <EmptyState title="No activity yet" description="Actions appear here once customers use the app." />
      ) : (
        <ul className="space-y-3">
          {shown.map((event) => (
            <li key={event.event_type}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="text-foreground">{eventLabel(event.event_type)}</span>
                <span className="tabular-nums text-muted-foreground">
                  <span className="font-medium text-foreground">{formatNumber(event.count)}</span> ({shareOf(event.count, total)}%)
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full" style={{ background: COLORS.bgSunken }}>
                <div className="h-full rounded-full" style={{ width: `${top > 0 ? (event.count / top) * 100 : 0}%`, background: COLORS.accent }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </ChartCard>
  );
}
