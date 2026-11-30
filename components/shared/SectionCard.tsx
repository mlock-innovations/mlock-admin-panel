import type { ReactNode } from 'react';

interface SectionCardProps {
  title: string;
  /** Sits on the right of the title, e.g. a small link or a count. */
  action?: ReactNode;
  children: ReactNode;
}

// A titled card used to group one topic inside a detail view.
export default function SectionCard({ title, action, children }: SectionCardProps) {
  return (
    <section aria-label={title} className="rounded-2xl border border-border bg-card p-4 shadow-xs">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}
