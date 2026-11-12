'use client';

import { useMemo, useState } from 'react';
import DataTable from '@/components/data-table/DataTable';
import Pagination from '@/components/data-table/Pagination';
import TableCard from '@/components/data-table/TableCard';
import PageContainer from '@/components/layout/PageContainer';
import EmptyState from '@/components/shared/EmptyState';
import ErrorBanner from '@/components/shared/ErrorBanner';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { paginate } from '@/lib/paginate';
import { useCan } from '@/lib/use-can';
import { usePricing } from '../hooks/usePricing';
import { buildMatrix, countRows, defaultCells, filterRows, stationsUsingDefault, type RowFilter } from '../lib/pricing-matrix';
import { summarizePricing } from '../lib/pricing-stats';
import type { PriceScope, PricingRule } from '../types/pricing.types';
import { BillingTimingCard } from './BillingTimingCard';
import { DefaultPricesCard } from './DefaultPricesCard';
import { PricingFilterBar } from './PricingFilterBar';
import { PricingSummaryStrip } from './PricingSummaryStrip';
import { StationPricePanel } from './StationPricePanel';
import { buildPricingColumns } from './pricing-columns';

// Eight stations per page, the same count as the Stations page, so the table fits on one screen.
const PRICING_PAGE_SIZE = 8;

// The scope for the all-stations default prices.
const DEFAULT_SCOPE: PriceScope = { stationId: null, stationName: null };

export function PricingView() {
  const { rules, stations, sizes, loading, error, createRule, updateRule, refresh } = usePricing();
  const canChangePricing = useCan('pricing.change');
  const [filter, setFilter] = useState<RowFilter>('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [scope, setScope] = useState<PriceScope | null>(null);

  const rows = useMemo(() => buildMatrix(rules, stations, sizes), [rules, stations, sizes]);
  const defaults = useMemo(() => defaultCells(rules, sizes), [rules, sizes]);
  const defaultRules = useMemo(
    () => Object.fromEntries(defaults.map((cell): [string, PricingRule | null] => [cell.size, cell.rule])),
    [defaults],
  );
  const usedBy = useMemo(() => Object.fromEntries(sizes.map(({ size }) => [size, stationsUsingDefault(rows, size)])), [rows, sizes]);
  const counts = useMemo(() => countRows(rows), [rows]);
  const summary = useMemo(() => summarizePricing(rules, stations, sizes), [rules, stations, sizes]);
  const visible = useMemo(() => filterRows(rows, filter, query), [rows, filter, query]);
  const slice = paginate(visible, page, PRICING_PAGE_SIZE);
  const columns = useMemo(() => {
    const all = buildPricingColumns(sizes, defaultRules, (next) => setScope(next));
    // The "Edit prices" column is only for admins who may change prices.
    return canChangePricing ? all : all.filter((column) => column.key !== 'edit');
  }, [sizes, defaultRules, canChangePricing]);

  // Any change to the filter or search goes back to the first page, so you are never left on an empty page.
  function changeFilter(next: RowFilter) {
    setFilter(next);
    setPage(1);
  }

  function changeQuery(next: string) {
    setQuery(next);
    setPage(1);
  }

  function clearFilters() {
    setFilter('all');
    setQuery('');
    setPage(1);
  }

  // The first load failed, so there is nothing to show yet.
  if (error !== '' && rules.length === 0 && stations.length === 0) {
    return (
      <PageContainer>
        <h1 className="sr-only">Pricing</h1>
        <ErrorBanner message={error} />
        <Button type="button" variant="outline" size="sm" onClick={() => void refresh()}>
          Try again
        </Button>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <h1 className="sr-only">Pricing</h1>

      {error ? <ErrorBanner message={error} /> : null}

      <div className="mb-6">
        <PricingSummaryStrip summary={summary} loading={loading} />
      </div>

      <div className="grid gap-6 2xl:grid-cols-[minmax(0,1fr)_440px] 2xl:items-start">
        <div className="grid gap-6 2xl:sticky 2xl:top-6 2xl:order-last">
          {loading ? (
            <Skeleton className="h-72 w-full rounded-2xl" />
          ) : (
            <DefaultPricesCard sizes={sizes} cells={defaults} usedBy={usedBy} canEdit={canChangePricing} onEdit={() => setScope(DEFAULT_SCOPE)} />
          )}
          <BillingTimingCard />
        </div>

        <div className="min-w-0">
          <TableCard>
            <PricingFilterBar counts={counts} filter={filter} query={query} onFilterChange={changeFilter} onQueryChange={changeQuery} onClear={clearFilters} />

            {loading ? (
              <div className="space-y-3 p-4">
                {[0, 1, 2, 3].map((row) => (
                  <Skeleton key={row} className="h-12 w-full" />
                ))}
              </div>
            ) : rows.length === 0 ? (
              <EmptyState title="No stations yet" description="Station prices appear here once stations exist. The default prices still apply to new stations." />
            ) : visible.length === 0 ? (
              <EmptyState title="No stations match" description="Try a different filter or search." />
            ) : (
              <DataTable
                ariaLabel="Station prices"
                columns={columns}
                rows={slice.items}
                rowKey={(row) => row.stationId}
                selectedKey={scope?.stationId ?? null}
                onRowClick={
                  // The panel that opens is also the price editor, so rows are only clickable for admins who may change prices.
                  canChangePricing ? (row) => setScope({ stationId: row.stationId, stationName: row.stationName }) : undefined
                }
              />
            )}

            <Pagination
              page={slice.page}
              pageCount={slice.pageCount}
              from={slice.from}
              to={slice.to}
              total={slice.total}
              onPageChange={setPage}
              itemLabel="stations"
            />

            <p className="border-t border-border px-4 py-3 text-xs text-muted-foreground">
              Grey uses the default. Amber Own is the station&apos;s own price, with its difference from the default. Red Not sold means no price applies. Click a row to edit its prices.
            </p>
          </TableCard>
        </div>
      </div>

      {scope ? (
        <StationPricePanel
          key={scope.stationId ?? 'defaults'}
          scope={scope}
          sizes={sizes}
          rules={rules}
          usedBy={usedBy}
          onClose={() => setScope(null)}
          onCreate={createRule}
          onUpdate={updateRule}
        />
      ) : null}
    </PageContainer>
  );
}
