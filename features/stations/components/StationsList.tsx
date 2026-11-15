'use client';

import { useMemo, useState, type ReactNode } from 'react';
import DataTable from '@/components/data-table/DataTable';
import Pagination from '@/components/data-table/Pagination';
import TableCard from '@/components/data-table/TableCard';
import EmptyState from '@/components/shared/EmptyState';
import { Skeleton } from '@/components/ui/skeleton';
import { paginate } from '@/lib/paginate';
import { countByStatus, filterStations, type StatusFilter } from '../lib/stations-filter';
import type { Station } from '../types/station.types';
import { StationFilters } from './StationFilters';
import { buildStationColumns } from './stations-columns';

// Eight rows keep the whole Stations page on one screen, so the map beside it never has to scroll away.
const STATIONS_PAGE_SIZE = 8;

interface StationsListProps {
  stations: Station[];
  loading: boolean;
  selectedId: string | null;
  onSelect: (stationId: string) => void;
  /** Buttons shown at the right end of the filter row, for example Add Station. */
  actions?: ReactNode;
}

export function StationsList({ stations, loading, selectedId, onSelect, actions }: StationsListProps) {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [page, setPage] = useState(1);

  const counts = useMemo(() => countByStatus(stations), [stations]);
  const filtered = useMemo(() => filterStations(stations, status, search), [stations, status, search]);
  const slice = paginate(filtered, page, STATIONS_PAGE_SIZE);
  const columns = useMemo(() => buildStationColumns((station) => onSelect(station.id)), [onSelect]);

  function changeSearch(value: string) {
    setSearch(value);
    setPage(1);
  }

  function changeStatus(value: StatusFilter) {
    setStatus(value);
    setPage(1);
  }

  return (
    <TableCard>
      <div className="flex flex-wrap items-center gap-3 border-b border-border p-4">
        <div className="min-w-0 flex-1">
          <StationFilters search={search} onSearchChange={changeSearch} status={status} onStatusChange={changeStatus} counts={counts} />
        </div>
        {actions}
      </div>
      {loading ? (
        <div className="space-y-3 p-4">
          {[0, 1, 2, 3, 4, 5].map((row) => (
            <Skeleton key={row} className="h-12 w-full" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        stations.length === 0 ? (
          <EmptyState title="No stations yet" description="Add your first station to get started." />
        ) : (
          <EmptyState title="No stations match" description="Try a different search or filter." />
        )
      ) : (
        <DataTable
          ariaLabel="Stations"
          columns={columns}
          rows={slice.items}
          rowKey={(station) => station.id}
          selectedKey={selectedId}
          onRowClick={(station) => onSelect(station.id)}
        />
      )}
      <Pagination
        page={slice.page}
        pageCount={slice.pageCount}
        from={slice.from}
        to={slice.to}
        total={slice.total}
        onPageChange={setPage}
        itemLabel="stations"
      />
    </TableCard>
  );
}
