import type { ReactNode } from 'react';

export interface StackedItem {
  /** Optional stable key; use it when two rows can share the same label. */
  id?: string;
  label: string;
  value: ReactNode;
}

// Label above value, one row per fact, with a thin divider between rows.
export default function StackedDetails({ items }: { items: StackedItem[] }) {
  return (
    <dl className="divide-y divide-border">
      {items.map((item) => (
        <div key={item.id ?? item.label} className="py-2.5 first:pt-0 last:pb-0">
          <dt className="text-xs text-muted-foreground">{item.label}</dt>
          <dd className="mt-0.5 min-w-0 text-sm font-medium break-words text-foreground">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
