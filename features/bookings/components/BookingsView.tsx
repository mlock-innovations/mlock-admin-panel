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
import { useBookings } from '../hooks/useBookings';
import { useBookingsSummary } from '../hooks/useBookingsSummary';
import { BookingDetailSheet } from './BookingDetailSheet';
import { buildBookingColumns } from './booking-columns';
import { BookingsFilterBar } from './BookingsFilterBar';
import { BookingsSummaryCards } from './BookingsSummaryCards';

export function BookingsView() {
  const { bookings, total, loading, error, filters, pagination, applyFilters, refresh } = useBookings();
  const { summary, loading: summaryLoading, refresh: refreshSummary } = useBookingsSummary();
  const { selectedId, select, clear } = useUrlSelection();
  const columns = useMemo(() => buildBookingColumns((booking) => select(booking.id)), [select]);

  function handleClear() {
    pagination.reset();
    filters.clear();
  }

  return (
    <PageContainer>
      <h1 className="sr-only">Bookings</h1>

      {error ? <ErrorBanner message={error} /> : null}

      <BookingsSummaryCards summary={summary} loading={summaryLoading} />

      <TableCard>
        <BookingsFilterBar filters={filters.applied} hasActive={filters.hasActive} onApply={applyFilters} onClear={handleClear} />

        {loading ? (
          <div className="space-y-3 p-4">
            {[0, 1, 2, 3, 4, 5].map((row) => (
              <Skeleton key={row} className="h-12 w-full" />
            ))}
          </div>
        ) : bookings.length === 0 ? (
          filters.hasActive ? (
            <EmptyState title="No bookings match" description="Try a different status, date range or search." />
          ) : (
            <EmptyState title="No bookings yet" description="Bookings from all stations will appear here." />
          )
        ) : (
          <DataTable
            ariaLabel="Bookings"
            columns={columns}
            rows={bookings}
            rowKey={(booking) => booking.id}
            selectedKey={selectedId}
            onRowClick={(booking) => select(booking.id)}
          />
        )}

        <Pagination
          page={pagination.page + 1}
          pageCount={pagination.totalPages}
          from={pagination.from}
          to={pagination.to}
          total={total}
          onPageChange={(page) => pagination.goToPage(page - 1)}
          itemLabel="bookings"
        />
      </TableCard>

      {selectedId && (
        <BookingDetailSheet
          bookingId={selectedId}
          onClose={clear}
          onActionSuccess={() => {
            clear();
            refresh();
            void refreshSummary();
          }}
        />
      )}
    </PageContainer>
  );
}
