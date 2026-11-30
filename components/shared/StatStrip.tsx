import type { LucideIcon } from 'lucide-react';
import IconTile from './IconTile';
import type { Tone } from './tone';

export interface StatItem {
  key: string;
  label: string;
  value: string;
  caption: string;
  icon: LucideIcon;
  tone: Tone;
}

// Tailwind only generates class names it can see written out in full, so each option is a literal.
const LG_COLUMNS: Record<1 | 2 | 3 | 4 | 5, string> = { 1: 'lg:grid-cols-1', 2: 'lg:grid-cols-2', 3: 'lg:grid-cols-3', 4: 'lg:grid-cols-4', 5: 'lg:grid-cols-5' };
// A single cell stays one column on tablets too; every other size keeps the two columns it always had.
const SM_COLUMNS: Record<1 | 2 | 3 | 4 | 5, string> = { 1: 'sm:grid-cols-1', 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-2', 4: 'sm:grid-cols-2', 5: 'sm:grid-cols-2' };

// One rounded card split into cells: icon and label, a big number, a one-line caption.
export default function StatStrip({ items, columns = 5 }: { items: StatItem[]; columns?: 1 | 2 | 3 | 4 | 5 }) {
  return (
    <div className={`grid grid-cols-1 overflow-hidden rounded-2xl border border-border bg-card shadow-xs ${SM_COLUMNS[columns]} ${LG_COLUMNS[columns]}`}>
      {items.map((item) => (
        <div
          key={item.key}
          className="border-b border-border p-4 last:border-b-0 lg:border-b-0 lg:border-r lg:last:border-r-0"
        >
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <IconTile icon={item.icon} tone={item.tone} size={28} />
            {item.label}
          </div>
          <div className="mt-3 text-2xl font-semibold tabular-nums text-foreground">{item.value}</div>
          <div className="mt-1 text-xs text-muted-foreground">{item.caption}</div>
        </div>
      ))}
    </div>
  );
}
