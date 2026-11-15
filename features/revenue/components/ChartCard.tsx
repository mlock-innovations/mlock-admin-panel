import type { ReactNode } from 'react';

interface ChartCardProps {
  title: string;
  subtitle?: string;
  /** Controls on the right of the title, such as a measure switch. */
  actions?: ReactNode;
  children: ReactNode;
}

// The frame every chart on the Revenue page sits in.
export default function ChartCard({ title, subtitle, actions, children }: ChartCardProps) {
  return (
    <section aria-label={title} className="rounded-2xl border border-border bg-card p-5 shadow-xs">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          {subtitle ? <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      {children}
    </section>
  );
}
