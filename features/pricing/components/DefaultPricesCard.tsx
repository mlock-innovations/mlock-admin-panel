'use client';

import IconTile from '@/components/shared/IconTile';
import SectionCard from '@/components/shared/SectionCard';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { formatDuration } from '@/utils/formatters';
import { formatPrice, type PriceCell } from '../lib/pricing-matrix';
import type { PricingSizeOption } from '../types/pricing.types';
import { sizeIcon } from './size-icons';

interface DefaultPricesCardProps {
  sizes: readonly PricingSizeOption[];
  /** One cell per size, from defaultCells(). */
  cells: readonly PriceCell[];
  /** For each size, how many stations take their price from the default. */
  usedBy: Readonly<Record<string, number>>;
  /** Opens the panel where all four default prices are edited. */
  onEdit: () => void;
  /** False hides the Edit prices button from admins who may not change prices. */
  canEdit: boolean;
}

// The all-stations default price for each locker size, as four compact tiles. A station without its own
// price charges this. The tiles only display; the one Edit button opens the panel for all four sizes.
// A size with no default is shown in red.
export function DefaultPricesCard({ sizes, cells, usedBy, canEdit, onEdit }: DefaultPricesCardProps) {
  return (
    <SectionCard
      title="Default prices"
      action={
        canEdit ? (
          <Button type="button" variant="outline" size="sm" onClick={onEdit}>
            Edit prices
          </Button>
        ) : null
      }
    >
      <p className="mb-3 text-xs text-muted-foreground">Used where a station has no own price.</p>
      <div className="grid grid-cols-2 gap-3">
        {sizes.map(({ size, label }) => {
          const rule = cells.find((cell) => cell.size === size)?.rule ?? null;
          const count = usedBy[size] ?? 0;
          const Icon = sizeIcon(size);
          return (
            <div key={size} className={cn('rounded-xl border border-border p-3', !rule && 'border-dashed')}>
              <span className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <IconTile icon={Icon} tone={rule ? 'info' : 'danger'} size={24} />
                {label}
              </span>
              {rule ? (
                <>
                  <span className="mt-2 block text-xl font-semibold tabular-nums text-foreground">
                    {formatPrice(rule.pricePerHourPaise)}
                    <span className="ml-1 text-xs font-normal text-muted-foreground">/hour</span>
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {formatDuration(rule.minDurationMinutes)}–{formatDuration(rule.maxDurationMinutes)} · {count} {count === 1 ? 'station' : 'stations'}
                  </span>
                </>
              ) : (
                <>
                  <span className="mt-2 block text-sm font-medium text-foreground">No default price</span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {canEdit ? 'Use Edit prices to set one.' : 'Ask an admin who can change pricing to set one.'}
                  </span>
                </>
              )}
            </div>
          );
        })}
      </div>
    </SectionCard>
  );
}
