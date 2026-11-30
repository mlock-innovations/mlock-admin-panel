import { Skeleton } from '@/components/ui/skeleton';
import type { AlertSummary } from '../lib/alert-summary';

interface AlertsSummaryProps {
  summary: AlertSummary | null;
  loading: boolean;
}

interface Card {
  label: string;
  value: number;
  hint: string;
  alarming: boolean;
}

// Four counts above the list. The Critical number turns red when anything critical is open.
export function AlertsSummary({ summary, loading }: AlertsSummaryProps) {
  if (loading || !summary) {
    return (
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-busy="true">
        {[0, 1, 2, 3].map((card) => (
          <Skeleton key={card} className="h-24 w-full rounded-2xl" />
        ))}
      </div>
    );
  }

  const cards: Card[] = [
    { label: 'Open alerts', value: summary.totalOpen, hint: 'Still need attention', alarming: false },
    { label: 'Critical', value: summary.criticalOpen, hint: 'Open and critical', alarming: summary.criticalOpen > 0 },
    { label: 'Refund alerts', value: summary.refundAlerts, hint: 'Open, about refunds', alarming: false },
    { label: 'Resolved in 24 hours', value: summary.resolved24h, hint: 'Closed by the team', alarming: false },
  ];

  return (
    <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map((card) => (
        <div key={card.label} className="rounded-2xl border border-border bg-card p-4 shadow-xs">
          <p className="text-xs text-muted-foreground">{card.label}</p>
          <p className={card.alarming ? 'mt-1 text-2xl font-semibold tabular-nums text-[var(--c-danger-text)]' : 'mt-1 text-2xl font-semibold tabular-nums text-foreground'}>{card.value}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{card.hint}</p>
        </div>
      ))}
    </div>
  );
}
