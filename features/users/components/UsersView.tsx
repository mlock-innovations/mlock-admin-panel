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
import { useUsers } from '../hooks/useUsers';
import { useUsersSummary } from '../hooks/useUsersSummary';
import { UserDetailSheet } from './UserDetailSheet';
import { UsersFilterBar } from './UsersFilterBar';
import { UsersSummaryCards } from './UsersSummaryCards';
import { buildUserColumns } from './user-columns';

export function UsersView() {
  const { users, total, loading, error, filters, pagination, applyFilters, loadedAt, refresh } = useUsers();
  const { selectedId, select, clear } = useUrlSelection();
  const { summary, loading: summaryLoading, refresh: refreshSummary } = useUsersSummary();
  const columns = useMemo(() => buildUserColumns((user) => select(user.id), loadedAt), [select, loadedAt]);

  function handleClear() {
    pagination.reset();
    filters.clear();
  }

  return (
    <PageContainer>
      <h1 className="sr-only">Users</h1>

      {error ? <ErrorBanner message={error} /> : null}

      <UsersSummaryCards summary={summary} loading={summaryLoading} />

      <TableCard>
        <UsersFilterBar filters={filters.applied} hasActive={filters.hasActive} onApply={applyFilters} onClear={handleClear} />

        {loading ? (
          <div className="space-y-3 p-4">
            {[0, 1, 2, 3, 4, 5].map((row) => (
              <Skeleton key={row} className="h-12 w-full" />
            ))}
          </div>
        ) : users.length === 0 ? (
          filters.hasActive ? (
            <EmptyState title="No users match" description="Try a different status or search." />
          ) : (
            <EmptyState title="No users yet" description="Registered customers will appear here." />
          )
        ) : (
          <DataTable
            ariaLabel="Users"
            columns={columns}
            rows={users}
            rowKey={(user) => user.id}
            selectedKey={selectedId}
            onRowClick={(user) => select(user.id)}
          />
        )}

        <Pagination
          page={pagination.page + 1}
          pageCount={pagination.totalPages}
          from={pagination.from}
          to={pagination.to}
          total={total}
          onPageChange={(page) => pagination.goToPage(page - 1)}
          itemLabel="users"
        />
      </TableCard>

      {selectedId && <UserDetailSheet userId={selectedId} onClose={clear} onStatusChanged={() => {
          refresh();
          void refreshSummary();
        }} />}
    </PageContainer>
  );
}
