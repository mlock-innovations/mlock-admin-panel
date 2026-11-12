import { COLORS } from '@/utils/constants';
import { formatPercent, formatRupeesShort } from '@/utils/formatters';
import { meaningOf } from '../lib/glossary';
import type { RevenueKpis } from '../lib/report-math';
import ChartCard from './ChartCard';

interface Step {
  label: string;
  term: string;
  amount: number;
  kind: 'total' | 'minus' | 'result';
}

const BAR_COLOR = { total: COLORS.borderStrong, minus: COLORS.textGhost, result: COLORS.accent } as const;

// Follows the money from the full price to what the business keeps: each step is a bar sized against the gross value.
export default function MoneyBridge({ kpis }: { kpis: RevenueKpis }) {
  const steps: Step[] = [
    { label: 'Gross booking value', term: 'Gross booking value', amount: kpis.grossPaise, kind: 'total' },
    { label: 'Discounts', term: 'Discounts', amount: kpis.discountPaise, kind: 'minus' },
    { label: 'Billed to customers', term: 'Billed amount', amount: kpis.billedPaise, kind: 'total' },
    { label: 'Refunds', term: 'Refunds', amount: kpis.refundedPaise, kind: 'minus' },
    { label: 'Net revenue', term: 'Net revenue', amount: kpis.netPaise, kind: 'result' },
  ];
  const scale = kpis.grossPaise > 0 ? kpis.grossPaise : 1;

  return (
    <ChartCard title="Where the money goes" subtitle="From the full price to what is kept">
      <ul className="space-y-3">
        {steps.map((step) => {
          const width = step.amount > 0 ? Math.max(2, Math.min(100, (step.amount / scale) * 100)) : 0;
          return (
            <li key={step.label} title={meaningOf(step.term)}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className={step.kind === 'result' ? 'font-semibold text-foreground' : 'text-muted-foreground'}>
                  {step.kind === 'minus' ? 'Less: ' : ''}
                  {step.label}
                </span>
                <span className="font-semibold tabular-nums text-foreground">
                  {step.kind === 'minus' && step.amount > 0 ? '-' : ''}
                  {formatRupeesShort(step.amount)}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-border/60">
                <div className="h-full rounded-full" style={{ width: `${width}%`, background: BAR_COLOR[step.kind] }} />
              </div>
            </li>
          );
        })}
      </ul>
      <dl className="mt-5 space-y-2 border-t border-border pt-4 text-sm">
        <div className="flex justify-between gap-3" title="The part of billed money that customers paid from their wallet balance.">
          <dt className="text-muted-foreground">Paid from wallet</dt>
          <dd className="tabular-nums text-foreground">
            {formatRupeesShort(kpis.walletPaise)} <span className="text-muted-foreground">({formatPercent(kpis.walletShare, true)} of billed)</span>
          </dd>
        </div>
        <div className="flex justify-between gap-3" title={meaningOf('Lost revenue')}>
          <dt className="text-muted-foreground">Not earned: cancelled and expired</dt>
          <dd className="tabular-nums text-foreground">{formatRupeesShort(kpis.lostPaise)}</dd>
        </div>
      </dl>
    </ChartCard>
  );
}
