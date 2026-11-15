'use client';

import { useMemo, useState } from 'react';
import { Headphones } from 'lucide-react';
import DataTable from '@/components/data-table/DataTable';
import Pagination from '@/components/data-table/Pagination';
import TableCard from '@/components/data-table/TableCard';
import PageContainer from '@/components/layout/PageContainer';
import EmptyState from '@/components/shared/EmptyState';
import ErrorBanner from '@/components/shared/ErrorBanner';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useUrlSelection } from '@/hooks/useUrlSelection';
import { useSupport } from '../hooks/useSupport';
import { emptyMessage } from '../lib/support-query';
import { SupportFilterBar } from './SupportFilterBar';
import { SupportSummary } from './SupportSummary';
import { TicketDetailPanel } from './TicketDetailPanel';
import { buildSupportColumns } from './support-columns';

// The Support page: the queue of customer tickets, most urgent first. Open a row to handle it.
// The address bar remembers which ticket is open, so a refresh keeps it open.
export function SupportView() {
  const { tickets, total, summary, loading, error, filters, pagination, applyFilters, clear, refresh } = useSupport();
  const { selectedId, select, clear: closePanel } = useUrlSelection();
  const columns = useMemo(() => buildSupportColumns(), []);
  const [searchKey, setSearchKey] = useState(0);
  const empty = emptyMessage(filters);
  const opened = selectedId ? (tickets.find((ticket) => ticket.id === selectedId) ?? null) : null;

  function handleClear() {
    clear();
    setSearchKey((key) => key + 1);
  }

  return (
    <PageContainer>
      <h1 className="sr-only">Support</h1>

      <div className="space-y-4">
        <SupportSummary summary={summary} />

        {error ? (
          <div className="space-y-2">
            <ErrorBanner message={error} />
            <Button type="button" variant="outline" size="sm" onClick={() => void refresh()}>
              Try again
            </Button>
          </div>
        ) : null}

        <TableCard>
          <SupportFilterBar filters={filters} summary={summary} total={total} searchKey={searchKey} onApply={applyFilters} onClear={handleClear} />

          {loading ? (
            <div className="space-y-3 p-4">
              {[0, 1, 2, 3, 4].map((row) => (
                <Skeleton key={row} className="h-14 w-full" />
              ))}
            </div>
          ) : tickets.length === 0 ? (
            <EmptyState title={empty.title} description={empty.description} icon={<Headphones size={32} />} />
          ) : (
            <DataTable ariaLabel="Support tickets" columns={columns} rows={tickets} rowKey={(ticket) => ticket.id} selectedKey={selectedId} onRowClick={(ticket) => select(ticket.id)} />
          )}

          <Pagination
            page={pagination.page + 1}
            pageCount={pagination.totalPages}
            from={pagination.from}
            to={pagination.to}
            total={total}
            onPageChange={(page) => pagination.goToPage(page - 1)}
            itemLabel="tickets"
          />
        </TableCard>
      </div>

      {selectedId ? <TicketDetailPanel key={selectedId} ticketId={selectedId} row={opened} onChanged={() => void refresh()} onClose={closePanel} /> : null}
    </PageContainer>
  );
}
