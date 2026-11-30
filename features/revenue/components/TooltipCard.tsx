export interface TooltipRow {
  label: string;
  value: string;
  color: string;
}

interface TooltipCardProps {
  title: string;
  rows: TooltipRow[];
}

// The box that appears when you hover a chart. The value leads and the name follows; a short line in the series
// colour tells the rows apart.
export default function TooltipCard({ title, rows }: TooltipCardProps) {
  return (
    <div className="min-w-48 rounded-xl border border-border bg-card px-3 py-2.5 text-xs shadow-lg">
      <div className="mb-1.5 font-medium text-foreground">{title}</div>
      <ul className="space-y-1">
        {rows.map((row) => (
          <li key={row.label} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <span aria-hidden="true" className="h-0.5 w-3 rounded-full" style={{ background: row.color }} />
              {row.label}
            </span>
            <span className="font-semibold tabular-nums text-foreground">{row.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
