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
import { useUrlSelection } from '@/hooks/useUrlSelection';
import { useAuditLog } from '../hooks/useAuditLog';
import type { AuditEntry } from '../types/audit.types';
import { AuditDetailPanel } from './AuditDetailPanel';
import { AuditFilterBar } from './AuditFilterBar';
import { buildAuditColumns } from './audit-columns';

// The Audit Log page: every recorded admin action, newest first. Open a row to see exactly what changed.
// The address bar remembers which row was opened. Stepping to a newer or older entry, or to a related one,
// only changes what the panel shows, so closing the panel is always one click.
export function AuditView() {
  const { entries, total, loading, error, filters, pagination, applyFilters, refresh } = useAuditLog();
  const { selectedId, select, clear } = useUrlSelection();
  const columns = useMemo(() => buildAuditColumns(), []);
  const [searchKey, setSearchKey] = useState(0);
  const [viewing, setViewing] = useState<{ forId: string; entry: AuditEntry } | null>(null);

  const opened = selectedId ? (entries.find((entry) => entry.id === selectedId) ?? null) : null;
  const current = viewing !== null && viewing.forId === selectedId ? viewing.entry : opened;
  const index = current ? entries.findIndex((entry) => entry.id === current.id) : -1;
  const newer = index > 0 ? (entries[index - 1] ?? null) : null;
  const older = index >= 0 ? (entries[index + 1] ?? null) : null;
  const position = index >= 0 ? 'Entry ' + (pagination.from + index) + ' of ' + total : null;

  function handleClear() {
    pagination.reset();
    filters.clear();
    setSearchKey((key) => key + 1);
  }

  function handleNavigate(entry: AuditEntry) {
    if (selectedId) setViewing({ forId: selectedId, entry });
  }

  return (
    <PageContainer>
      <h1 className="sr-only">Audit Log</h1>

      <div className="space-y-4">
        {error ? (
          <div className="space-y-2">
            <ErrorBanner message={error} />
            <Button type="button" variant="outline" size="sm" onClick={() => void refresh()}>
              Try again
            </Button>
          </div>
        ) : null}

        <TableCard>
          <AuditFilterBar filters={filters.applied} hasActive={filters.hasActive} total={total} searchKey={searchKey} onApply={applyFilters} onClear={handleClear} />

          {loading ? (
            <div className="space-y-3 p-4">
              {[0, 1, 2, 3, 4, 5].map((row) => (
                <Skeleton key={row} className="h-12 w-full" />
              ))}
            </div>
          ) : entries.length === 0 ? (
            filters.hasActive ? (
              <EmptyState title="No matching actions" description="Try different words, another record type or a wider date range." />
            ) : (
              <EmptyState title="Nothing recorded yet" description="Admin actions such as refunds, price changes and sign-ins appear here automatically." />
            )
          ) : (
            <DataTable ariaLabel="Audit log" columns={columns} rows={entries} rowKey={(entry) => entry.id} selectedKey={selectedId} onRowClick={(entry) => select(entry.id)} />
          )}

          <Pagination
            page={pagination.page + 1}
            pageCount={pagination.totalPages}
            from={pagination.from}
            to={pagination.to}
            total={total}
            onPageChange={(page) => pagination.goToPage(page - 1)}
            itemLabel="actions"
          />
        </TableCard>
      </div>

      {current ? <AuditDetailPanel entry={current} newer={newer} older={older} position={position} onNavigate={handleNavigate} onClose={clear} /> : null}
    </PageContainer>
  );
}
