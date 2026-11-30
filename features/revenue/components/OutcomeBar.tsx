import EmptyState from '@/components/shared/EmptyState';
import { TONE_COLOR, type Tone } from '@/components/shared/tone';
import { formatNumber, formatPercent } from '@/utils/formatters';
import { shareOf } from '../lib/report-shape';
import type { BreakdownRow } from '../types/report.types';
import ChartCard from './ChartCard';

interface Outcome {
  label: string;
  count: number;
  tone: Tone;
}

// How the period's bookings ended: one bar split into completed, active, cancelled and expired.
export default function OutcomeBar({ row }: { row: BreakdownRow }) {
  const outcomes: Outcome[] = [
    { label: 'Completed', count: row.completed, tone: 'success' },
    { label: 'Active now', count: Math.max(row.paid_bookings - row.completed, 0), tone: 'info' },
    { label: 'Cancelled', count: row.cancelled, tone: 'warning' },
    { label: 'Expired', count: row.expired, tone: 'danger' },
  ];

  return (
    <ChartCard title="How bookings ended" subtitle={`${formatNumber(row.bookings)} bookings made in this period`}>
      {row.bookings === 0 ? (
        <EmptyState title="No bookings in this period" />
      ) : (
        <>
          <div className="flex h-3 gap-0.5 overflow-hidden rounded-full" role="img" aria-label="Share of bookings by outcome">
            {outcomes
              .filter((outcome) => outcome.count > 0)
              .map((outcome) => (
                <div key={outcome.label} className="h-full rounded-sm" style={{ width: `${shareOf(outcome.count, row.bookings) * 100}%`, background: TONE_COLOR[outcome.tone] }} />
              ))}
          </div>
          <ul className="mt-5 space-y-2.5 text-sm">
            {outcomes.map((outcome) => (
              <li key={outcome.label} className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <span aria-hidden="true" className="size-2 rounded-full" style={{ background: TONE_COLOR[outcome.tone] }} />
                  {outcome.label}
                </span>
                <span className="tabular-nums text-foreground">
                  <span className="font-semibold">{formatNumber(outcome.count)}</span>
                  <span className="ml-2 text-muted-foreground">{formatPercent(shareOf(outcome.count, row.bookings), true)}</span>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </ChartCard>
  );
}
