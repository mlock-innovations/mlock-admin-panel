import type { ReactNode } from 'react';
import Sparkline from './Sparkline';

interface KpiTileProps {
  label: string;
  value: string;
  /** What the figure means, shown on hover. */
  hint: string;
  /** A short line under the value, such as a share of another figure. */
  detail?: string;
  /** The figure over the period, drawn as a small line on the right. */
  trend?: readonly number[];
  /** Usually a DeltaChip. */
  children?: ReactNode;
}

export default function KpiTile({ label, value, hint, detail, trend, children }: KpiTileProps) {
  return (
    <div className="flex items-end justify-between gap-4 rounded-2xl border border-border bg-card p-4 shadow-xs">
      <div className="min-w-0">
        <div className="text-sm text-muted-foreground" title={hint}>{label}</div>
        <div className="mt-2 text-2xl font-semibold text-foreground">{value}</div>
        {detail ? <div className="mt-0.5 text-xs text-muted-foreground">{detail}</div> : null}
        {children ? <div className="mt-3">{children}</div> : null}
      </div>
      {trend && trend.length > 1 ? (
        <div className="shrink-0 self-center">
          <Sparkline values={trend} label={`${label} over the period`} width={140} height={52} />
        </div>
      ) : null}
    </div>
  );
}
