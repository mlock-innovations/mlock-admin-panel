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
import { usePayments } from '../hooks/usePayments';
import { usePaymentsSummary } from '../hooks/usePaymentsSummary';
import { PaymentDetailSheet } from './PaymentDetailSheet';
import { buildPaymentColumns } from './payment-columns';
import { PaymentsFilterBar } from './PaymentsFilterBar';
import { PaymentsSummaryCards } from './PaymentsSummaryCards';

export function PaymentsView() {
  const { payments, total, loading, error, filters, pagination, applyFilters } = usePayments();
  const { summary, loading: summaryLoading } = usePaymentsSummary();
  const { selectedId, select, clear } = useUrlSelection();
  const columns = useMemo(() => buildPaymentColumns((payment) => select(payment.id)), [select]);

  function handleClear() {
    pagination.reset();
    filters.clear();
  }

  return (
    <PageContainer>
      <h1 className="sr-only">Payments</h1>

      {error ? <ErrorBanner message={error} /> : null}

      <PaymentsSummaryCards summary={summary} loading={summaryLoading} />

      <TableCard>
        <PaymentsFilterBar filters={filters.applied} hasActive={filters.hasActive} onApply={applyFilters} onClear={handleClear} />

        {loading ? (
          <div className="space-y-3 p-4">
            {[0, 1, 2, 3, 4, 5].map((row) => (
              <Skeleton key={row} className="h-12 w-full" />
            ))}
          </div>
        ) : payments.length === 0 ? (
          filters.hasActive ? (
            <EmptyState title="No payments match" description="Try a different status, date range or search." />
          ) : (
            <EmptyState title="No payments yet" description="Booking payments and wallet top-ups will appear here." />
          )
        ) : (
          <DataTable
            ariaLabel="Payments"
            columns={columns}
            rows={payments}
            rowKey={(payment) => payment.id}
            selectedKey={selectedId}
            onRowClick={(payment) => select(payment.id)}
          />
        )}

        <Pagination
          page={pagination.page + 1}
          pageCount={pagination.totalPages}
          from={pagination.from}
          to={pagination.to}
          total={total}
          onPageChange={(page) => pagination.goToPage(page - 1)}
          itemLabel="payments"
        />
      </TableCard>

      {selectedId && <PaymentDetailSheet paymentId={selectedId} onClose={clear} />}
    </PageContainer>
  );
}
