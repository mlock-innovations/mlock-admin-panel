'use client';

import { useMemo } from 'react';
import DataTable from '@/components/data-table/DataTable';
import Pagination from '@/components/data-table/Pagination';
import TableCard from '@/components/data-table/TableCard';
import PageContainer from '@/components/layout/PageContainer';
import EmptyState from '@/components/shared/EmptyState';
import ErrorBanner from '@/components/shared/ErrorBanner';
import { Skeleton } from '@/components/ui/skeleton';
import { useUrlSelection } from '@/hooks/useUrlSelection';
import { isUuid } from '../../wallet/lib/wallet-search';
import { useAlertList } from '../hooks/useAlertList';
import { useAlertSummary } from '../hooks/useAlertSummary';
import { buildAlertColumns } from './alert-columns';
import { AlertDetailSheet } from './AlertDetailSheet';
import { AlertsFilterBar } from './AlertsFilterBar';
import { AlertsSummary } from './AlertsSummary';

// The Alerts page: counts on top, then every alert, most severe first. Open a row to see what happened and what to do.
export function AlertsListView() {
  const { rows, total, loading, error, filters, pagination, applyFilters, refresh } = useAlertList();
  const { summary, loading: summaryLoading, error: summaryError, refresh: refreshSummary } = useAlertSummary();
  const { selectedId, select, clear } = useUrlSelection();
  const columns = useMemo(() => buildAlertColumns(), []);

  function handleClear() {
    pagination.reset();
    filters.clear();
  }

  async function handleChanged(): Promise<void> {
    await Promise.all([refresh(), refreshSummary()]);
  }

  return (
    <PageContainer>
      <h1 className="sr-only">Alerts</h1>

      {error ? <ErrorBanner message={error} /> : null}
      {summaryError ? <ErrorBanner message={summaryError} /> : null}

      <AlertsSummary summary={summary} loading={summaryLoading} />

      <TableCard>
        <AlertsFilterBar filters={filters.applied} hasActive={filters.hasActive} onApply={applyFilters} onClear={handleClear} />

        {loading ? (
          <div className="space-y-3 p-4">
            {[0, 1, 2, 3, 4, 5].map((row) => (
              <Skeleton key={row} className="h-12 w-full" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          filters.hasActive ? (
            <EmptyState title="No alerts match" description="Try a different status, severity or type." />
          ) : (
            <EmptyState title="No alerts" description="Problems that need attention, such as a refund that failed at Razorpay, will appear here." />
          )
        ) : (
          <DataTable ariaLabel="Alerts" columns={columns} rows={rows} rowKey={(alert) => alert.id} selectedKey={selectedId} onRowClick={(alert) => select(alert.id)} />
        )}

        <Pagination
          page={pagination.page + 1}
          pageCount={pagination.totalPages}
          from={pagination.from}
          to={pagination.to}
          total={total}
          onPageChange={(page) => pagination.goToPage(page - 1)}
          itemLabel="alerts"
        />
      </TableCard>

      {selectedId && isUuid(selectedId) ? <AlertDetailSheet key={selectedId} alertId={selectedId} onClose={clear} onChanged={handleChanged} /> : null}
    </PageContainer>
  );
}
