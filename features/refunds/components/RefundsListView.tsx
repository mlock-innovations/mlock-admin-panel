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
import { useRefundList } from '../hooks/useRefundList';
import { useRefundTotals } from '../hooks/useRefundTotals';
import { refundAttention } from '../lib/refund-attention';
import { buildRefundColumns } from './refund-columns';
import { RefundDetailSheet } from './RefundDetailSheet';
import { RefundsAttentionBanner } from './RefundsAttentionBanner';
import { RefundsFilterBar } from './RefundsFilterBar';
import { RefundsSummary } from './RefundsSummary';

// The Refunds page: totals and a failed-refund banner on top, then every refund, newest first.
// Open a row to see the refund's timeline and its Razorpay details.
export function RefundsListView() {
  const { rows, total, loading, error, loadedAt, filters, pagination, applyFilters } = useRefundList();
  const { totals, loading: totalsLoading } = useRefundTotals();
  const { selectedId, select, clear } = useUrlSelection();
  // "Overdue" is judged against the moment the rows were loaded.
  const columns = useMemo(() => buildRefundColumns(loadedAt), [loadedAt]);
  const attention = totals ? refundAttention(totals) : null;

  function handleClear() {
    pagination.reset();
    filters.clear();
  }

  return (
    <PageContainer>
      <h1 className="sr-only">Refunds</h1>

      {error ? <ErrorBanner message={error} /> : null}

      <RefundsSummary totals={totals} loading={totalsLoading} />

      <RefundsAttentionBanner
        attention={attention}
        showingFailed={filters.applied.status === 'failed'}
        onShowFailed={() => applyFilters({ status: 'failed' })}
      />

      <TableCard>
        <RefundsFilterBar filters={filters.applied} hasActive={filters.hasActive} onApply={applyFilters} onClear={handleClear} />

        {loading ? (
          <div className="space-y-3 p-4">
            {[0, 1, 2, 3, 4, 5].map((row) => (
              <Skeleton key={row} className="h-12 w-full" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          filters.hasActive ? (
            <EmptyState title="No refunds match" description="Try a different status or date range." />
          ) : (
            <EmptyState title="No refunds yet" description="Refunds issued for bookings will appear here." />
          )
        ) : (
          <DataTable
            ariaLabel="Refunds"
            columns={columns}
            rows={rows}
            rowKey={(refund) => refund.id}
            selectedKey={selectedId}
            onRowClick={(refund) => select(refund.id)}
          />
        )}

        <Pagination
          page={pagination.page + 1}
          pageCount={pagination.totalPages}
          from={pagination.from}
          to={pagination.to}
          total={total}
          onPageChange={(page) => pagination.goToPage(page - 1)}
          itemLabel="refunds"
        />
      </TableCard>

      {selectedId && isUuid(selectedId) ? <RefundDetailSheet key={selectedId} refundId={selectedId} onClose={clear} /> : null}
    </PageContainer>
  );
}
