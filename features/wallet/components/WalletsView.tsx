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
import { useUsers } from '../../users/hooks/useUsers';
import { useUsersSummary } from '../../users/hooks/useUsersSummary';
import { isUuid } from '../lib/wallet-search';
import { WALLET_DEFAULT_SORT } from '../lib/wallet-sort';
import { buildWalletListColumns } from './wallet-list-columns';
import { WalletDetailSheet } from './WalletDetailSheet';
import { WalletsFilterBar } from './WalletsFilterBar';
import { WalletsListSummary } from './WalletsListSummary';

// The Wallet page: every customer with their balance. Open a row to see that customer's
// transactions and outstanding charges, or to deduct money from the wallet.
export function WalletsView() {
  const { users, total, loading, error, filters, pagination, applyFilters, sort, changeSort, refresh } = useUsers({ initialSort: WALLET_DEFAULT_SORT });
  const { selectedId, select, clear } = useUrlSelection();
  const { summary, loading: summaryLoading, refresh: refreshSummary } = useUsersSummary();
  const columns = useMemo(() => buildWalletListColumns((user) => select(user.id)), [select]);

  function handleClear() {
    pagination.reset();
    filters.clear();
  }

  // A deduction changes the balance, so the list and the totals above it are loaded again.
  function handleWalletChanged() {
    void refresh();
    void refreshSummary();
  }

  return (
    <PageContainer>
      <h1 className="sr-only">Wallet</h1>

      {error ? <ErrorBanner message={error} /> : null}

      <WalletsListSummary summary={summary} loading={summaryLoading} />

      <TableCard>
        <WalletsFilterBar
          filters={filters.applied}
          hasActive={filters.hasActive}
          onApply={applyFilters}
          onClear={handleClear}
          sort={sort}
          onSortChange={changeSort}
        />

        {loading ? (
          <div className="space-y-3 p-4">
            {[0, 1, 2, 3, 4, 5].map((row) => (
              <Skeleton key={row} className="h-12 w-full" />
            ))}
          </div>
        ) : users.length === 0 && error ? null : users.length === 0 ? (
          filters.hasActive ? (
            <EmptyState title="No customers match" description="Try a different status or search." />
          ) : (
            <EmptyState title="No customers yet" description="Registered customers and their wallets will appear here." />
          )
        ) : (
          <DataTable
            ariaLabel="Customer wallets"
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
          itemLabel="customers"
        />
      </TableCard>

      {selectedId && isUuid(selectedId) ? <WalletDetailSheet userId={selectedId} onClose={clear} onWalletChanged={handleWalletChanged} /> : null}
    </PageContainer>
  );
}
