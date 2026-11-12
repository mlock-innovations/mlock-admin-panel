'use client';

import { useMemo, useState } from 'react';
import { AlertTriangle, MapPin, RefreshCw, ShieldCheck, X } from 'lucide-react';
import DataTable from '@/components/data-table/DataTable';
import Pagination from '@/components/data-table/Pagination';
import TableCard from '@/components/data-table/TableCard';
import PageContainer from '@/components/layout/PageContainer';
import EmptyState from '@/components/shared/EmptyState';
import ErrorBanner from '@/components/shared/ErrorBanner';
import FilterChips, { type ChipOption } from '@/components/shared/FilterChips';
import SearchInput from '@/components/shared/SearchInput';
import StatStrip, { type StatItem } from '@/components/shared/StatStrip';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { usePagination } from '@/hooks/usePagination';
import { formatTimeOnly } from '@/utils/formatters';
import { useEmergency } from '../hooks/useEmergency';
import { countStations, filterStations, type EmergencyFilter } from '../lib/emergency-list';
import type { EmergencyStationStatus } from '../types/emergency.types';
import { buildEmergencyColumns } from './emergency-columns';
import { EmergencyActionPanel } from './EmergencyActionPanel';

// Rows per page.
const EMERGENCY_PAGE_SIZE = 7;

export function EmergencyView() {
  const { stations, loading, error, actionLoading, actionError, actionSuccess, loadedAt, dismissMessages, goOffline, restore, refresh } = useEmergency();
  const [filter, setFilter] = useState<EmergencyFilter>('');
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  const counts = useMemo(() => countStations(stations), [stations]);
  const visible = useMemo(() => filterStations(stations, filter, query), [stations, filter, query]);
  const pagination = usePagination({ total: visible.length, pageSize: EMERGENCY_PAGE_SIZE });
  const pageIndex = Math.min(pagination.page, Math.max(0, pagination.totalPages - 1));
  const pageRows = visible.slice(pageIndex * EMERGENCY_PAGE_SIZE, (pageIndex + 1) * EMERGENCY_PAGE_SIZE);
  const selected = openId ? stations.find((s) => s.station_id === openId) : undefined;

  const columns = useMemo(
    () =>
      buildEmergencyColumns((station: EmergencyStationStatus) => {
        dismissMessages();
        setOpenId(station.station_id);
      }),
    [dismissMessages],
  );

  const chips: ChipOption<EmergencyFilter>[] = [
    { value: '', label: 'All', count: counts.total },
    { value: 'emergency', label: 'In emergency', count: counts.inEmergency, tone: 'danger' },
    { value: 'normal', label: 'Normal', count: counts.normal, tone: 'success' },
  ];

  const stats: StatItem[] = [
    { key: 'total', label: 'Stations', value: String(counts.total), caption: 'Listed here', icon: MapPin, tone: 'info' },
    {
      key: 'emergency',
      label: 'In emergency',
      value: String(counts.inEmergency),
      caption: counts.inEmergency === 0 ? 'None right now' : 'Waiting to be restored',
      icon: AlertTriangle,
      tone: counts.inEmergency > 0 ? 'danger' : 'neutral',
    },
    { key: 'normal', label: 'Normal', value: String(counts.normal), caption: 'Not in emergency', icon: ShieldCheck, tone: 'success' },
  ];

  // The first load failed, so there is nothing to show yet.
  if (error !== '' && stations.length === 0) {
    return (
      <PageContainer>
        <h1 className="sr-only">Emergency control</h1>
        <ErrorBanner message={error} />
        <Button type="button" variant="outline" size="sm" onClick={refresh}>
          Try again
        </Button>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <h1 className="sr-only">Emergency control</h1>

      {error ? <ErrorBanner message={error} /> : null}

      {counts.inEmergency > 0 ? (
        <div role="alert" className="mb-6 flex items-center gap-3 rounded-2xl border border-[var(--c-danger-border)] bg-[var(--c-danger-bg)] px-4 py-3 text-[var(--c-danger-text)]">
          <AlertTriangle aria-hidden="true" className="size-5 shrink-0" />
          <p className="text-sm font-medium">
            {counts.inEmergency === 1 ? '1 station is' : `${counts.inEmergency} stations are`} in emergency offline mode. Use Restore when it is safe to open again.
          </p>
          {filter !== 'emergency' ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="ml-auto shrink-0"
              onClick={() => {
                setFilter('emergency');
                pagination.reset();
              }}
            >
              Show
            </Button>
          ) : null}
        </div>
      ) : null}

      {actionSuccess ? (
        <div role="status" className="mb-6 flex items-center justify-between gap-3 rounded-2xl border border-[var(--c-success-border)] bg-[var(--c-success-bg)] px-4 py-3 text-sm text-[var(--c-success)]">
          <span>{actionSuccess}</span>
          <button
            type="button"
            aria-label="Dismiss message"
            onClick={dismissMessages}
            className="grid size-6 shrink-0 place-items-center rounded hover:bg-[var(--c-success-border)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
      ) : null}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          The kill switch blocks new bookings at a station and moves its available lockers to maintenance. Bookings already in progress are not cancelled.
        </p>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {loadedAt ? <span className="tabular-nums">Updated {formatTimeOnly(loadedAt)}</span> : null}
          <Button type="button" variant="outline" size="sm" onClick={refresh}>
            <RefreshCw aria-hidden="true" />
            Refresh
          </Button>
        </div>
      </div>

      {loading ? <Skeleton className="mb-6 h-28 w-full rounded-2xl" /> : <div className="mb-6"><StatStrip items={stats} columns={3} /></div>}

      <TableCard>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
          <FilterChips ariaLabel="Filter stations" options={chips} value={filter} onChange={(next) => { setFilter(next); pagination.reset(); }} />
          <SearchInput className="w-full sm:w-72" value={query} onChange={(next) => { setQuery(next); pagination.reset(); }} placeholder="Search station or city" ariaLabel="Search stations" />
        </div>

        {loading ? (
          <div className="space-y-3 p-4">
            {[0, 1, 2].map((row) => (
              <Skeleton key={row} className="h-12 w-full" />
            ))}
          </div>
        ) : stations.length === 0 ? (
          <EmptyState title="No stations yet" description="Stations appear here once they are added." />
        ) : visible.length === 0 ? (
          <EmptyState title="No stations match" description="Try a different filter or search." />
        ) : (
          <DataTable
            ariaLabel="Stations"
            columns={columns}
            rows={pageRows}
            rowKey={(station) => station.station_id}
            selectedKey={openId}
            onRowClick={(station) => {
              dismissMessages();
              setOpenId(station.station_id);
            }}
          />
        )}

        {loading ? null : (
          <Pagination
            page={pageIndex + 1}
            pageCount={pagination.totalPages}
            from={pagination.from}
            to={pagination.to}
            total={visible.length}
            onPageChange={(page) => pagination.goToPage(page - 1)}
            itemLabel="stations"
          />
        )}
      </TableCard>

      {selected ? (
        <EmergencyActionPanel
          key={selected.station_id}
          station={selected}
          busy={actionLoading === selected.station_id}
          error={actionError}
          onClose={() => setOpenId(null)}
          onGoOffline={goOffline}
          onRestore={restore}
        />
      ) : null}
    </PageContainer>
  );
}
