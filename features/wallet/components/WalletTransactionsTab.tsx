'use client';

import { useMemo, useState } from 'react';
import DataTable from '@/components/data-table/DataTable';
import TableCard from '@/components/data-table/TableCard';
import EmptyState from '@/components/shared/EmptyState';
import ErrorBanner from '@/components/shared/ErrorBanner';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { useWalletLedger } from '../hooks/useWalletLedger';
import { buildTopupTraceMap } from '../lib/topup-trace';
import {
  buildWalletTxChips,
  filterTransactions,
  transactionCountLabel,
  type WalletTransaction,
  type WalletTxFilter,
} from '../lib/wallet-transactions';
import { buildWalletColumns } from './wallet-columns';
import { WalletFilterBar } from './WalletFilterBar';
import { WalletTransactionPanel } from './WalletTransactionPanel';

const COLUMNS = buildWalletColumns();
const NO_TRANSACTIONS: readonly WalletTransaction[] = [];

interface WalletTransactionsTabProps {
  userId: string;
  /** The wallet ledger state, owned by the sheet so it survives switching tabs. */
  ledger: ReturnType<typeof useWalletLedger>;
}

// The Transactions tab: filter, table, "Load more", and the panel for one transaction.
export function WalletTransactionsTab({ userId, ledger }: WalletTransactionsTabProps) {
  const { data, lookup } = ledger;
  const [filter, setFilter] = useState<WalletTxFilter>('all');
  const [selectedTxId, setSelectedTxId] = useState<string | null>(null);

  const transactions = data?.transactions ?? NO_TRANSACTIONS;
  const total = data?.total ?? 0;

  const chips = useMemo(() => buildWalletTxChips(transactions, !ledger.hasMore), [transactions, ledger.hasMore]);
  const visible = useMemo(() => filterTransactions(transactions, filter), [transactions, filter]);
  const traceMap = useMemo(
    () => (data === null ? new Map() : buildTopupTraceMap(data.transactions, data.lifecycleTrace)),
    [data],
  );

  const selected = selectedTxId === null ? undefined : transactions.find((tx) => tx.id === selectedTxId);

  // The customer has no wallet yet: a normal state, so no error and no retry button.
  if (data === null && ledger.noWallet) {
    return (
      <EmptyState
        title="No wallet yet"
        description="This customer has not topped up or opened their wallet in the app. A wallet is created the first time they do either."
      />
    );
  }

  // First load failed: nothing to show yet.
  if (data === null && ledger.error !== '') {
    return (
      <div className="space-y-3">
        <ErrorBanner message={ledger.error} />
        <Button type="button" variant="outline" size="sm" onClick={() => void lookup(userId)}>
          Try again
        </Button>
      </div>
    );
  }

  if (data === null) {
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <>
      {ledger.refreshError ? (
        <div className="mb-4">
          <ErrorBanner message={ledger.refreshError} />
        </div>
      ) : null}

      <TableCard>
        <WalletFilterBar chips={chips} filter={filter} countLabel={transactionCountLabel(transactions.length, total)} onFilterChange={setFilter} />
        {transactions.length === 0 ? (
          <EmptyState title="No transactions yet" description="Top-ups, booking payments and refunds will appear here." />
        ) : visible.length === 0 ? (
          <EmptyState title="No transactions of this type" description="Try another type, or load more transactions." />
        ) : (
          <DataTable
            ariaLabel="Wallet transactions"
            columns={COLUMNS}
            rows={visible}
            rowKey={(tx) => tx.id}
            selectedKey={selectedTxId}
            onRowClick={(tx) => setSelectedTxId(tx.id)}
          />
        )}
      </TableCard>

      {ledger.hasMore ? (
        <div className="mt-4 flex flex-col items-center gap-2">
          <Button type="button" variant="outline" onClick={() => void ledger.loadMore()} disabled={ledger.loadingMore}>
            {ledger.loadingMore ? 'Loading…' : `Load more (${transactions.length} of ${total})`}
          </Button>
          {ledger.loadMoreError ? (
            <p role="alert" className="text-xs text-[var(--c-danger-text)]">
              {ledger.loadMoreError}
            </p>
          ) : null}
        </div>
      ) : null}

      {selected ? <WalletTransactionPanel transaction={selected} trace={traceMap.get(selected.id)} onClose={() => setSelectedTxId(null)} /> : null}
    </>
  );
}
