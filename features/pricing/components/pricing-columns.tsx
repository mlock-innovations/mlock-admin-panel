import { ChevronRight } from 'lucide-react';
import type { DataTableColumn } from '@/components/data-table/DataTable';
import ToneTag from '@/components/shared/ToneTag';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { formatPrice, type MatrixRow, type PriceCell } from '../lib/pricing-matrix';
import { formatDifference, priceDifference } from '../lib/pricing-stats';
import type { PriceScope, PricingRule, PricingSizeOption } from '../types/pricing.types';

interface PriceCellViewProps {
  cell: PriceCell;
  defaultRule: PricingRule | null;
}

// One price in the matrix. Grey is the default the station falls back to. An amber "Own" tag marks the
// station's own price and how far it is from the default. A red "Not sold" tag means no price applies.
function PriceCellView({ cell, defaultRule }: PriceCellViewProps) {
  const price = cell.rule ? formatPrice(cell.rule.pricePerHourPaise) : null;
  const difference = priceDifference(cell, defaultRule);
  return (
    <span className={cn('inline-flex items-center gap-2 text-sm tabular-nums', cell.source === 'own' ? 'font-semibold text-foreground' : 'text-muted-foreground')}>
      {price}
      {cell.source === 'own' ? <ToneTag tone="warning">{difference ? `Own ${formatDifference(difference)}` : 'Own'}</ToneTag> : null}
      {cell.source === 'none' ? <ToneTag tone="danger">Not sold</ToneTag> : null}
    </span>
  );
}

export function buildPricingColumns(
  sizes: readonly PricingSizeOption[],
  defaultRules: Readonly<Record<string, PricingRule | null>>,
  onOpen: (scope: PriceScope) => void,
): DataTableColumn<MatrixRow>[] {
  const stationColumn: DataTableColumn<MatrixRow> = {
    key: 'station',
    header: 'Station',
    render: (row) => (
      <div className="min-w-0">
        <div className="font-medium text-foreground">{row.stationName}</div>
        <div className="mt-0.5 text-xs text-muted-foreground">
          {row.ownCount === 0 ? 'Uses default prices' : row.ownCount === 1 ? '1 own price' : `${row.ownCount} own prices`}
        </div>
      </div>
    ),
  };

  const sizeColumns = sizes.map(
    ({ size, label }): DataTableColumn<MatrixRow> => ({
      key: size,
      header: label,
      render: (row) => {
        const cell = row.cells[size];
        return cell ? <PriceCellView cell={cell} defaultRule={defaultRules[size] ?? null} /> : null;
      },
    }),
  );

  // Clicking anywhere on a row opens the panel. This button is the same action for keyboard users.
  const editColumn: DataTableColumn<MatrixRow> = {
    key: 'edit',
    header: '',
    align: 'right',
    render: (row) => (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        aria-label={`Edit prices for ${row.stationName}`}
        onClick={() => onOpen({ stationId: row.stationId, stationName: row.stationName })}
      >
        Edit prices
        <ChevronRight aria-hidden="true" />
      </Button>
    ),
  };

  return [stationColumn, ...sizeColumns, editColumn];
}
