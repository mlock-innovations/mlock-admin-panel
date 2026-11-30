'use client';

import { useMemo, useState } from 'react';
import DataTable, { type DataTableColumn } from '@/components/data-table/DataTable';
import Pagination from '@/components/data-table/Pagination';
import TableCard from '@/components/data-table/TableCard';
import EmptyState from '@/components/shared/EmptyState';
import EntityCell from '@/components/shared/EntityCell';
import ErrorBanner from '@/components/shared/ErrorBanner';
import { Button } from '@/components/ui/button';
import { useCan } from '@/lib/use-can';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { paginate } from '@/lib/paginate';
import { recoverStation } from '../api/stations.api';
import { useStations } from '../hooks/useStations';
import { formatAddedDate, stationAddressNote } from '../lib/station-display';
import { filterStations } from '../lib/stations-filter';
import type { Station } from '../types/station.types';
import { StationCell } from './StationCell';

const DELETED_PAGE_SIZE = 8;

interface DeletedStationsProps {
  onBack: () => void;
  /** Called after a station is recovered so the live list can reload. */
  onRecovered: () => void;
}

// Stations that were moved to deleted. They are hidden from customers but kept in the database,
// so an admin can recover them here. Rows are read-only: a deleted station has no detail page.
export function DeletedStations({ onBack, onRecovered }: DeletedStationsProps) {
  const canRecover = useCan('stations.change');
  const { stations, loading, error, refresh } = useStations({ deleted: true });
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [recoveringId, setRecoveringId] = useState<string | null>(null);
  const [recoverError, setRecoverError] = useState('');
  const [notice, setNotice] = useState('');

  const filtered = useMemo(() => filterStations(stations, 'all', search), [stations, search]);
  const slice = paginate(filtered, page, DELETED_PAGE_SIZE);

  async function handleRecover(station: Station): Promise<void> {
    setRecoveringId(station.id);
    setRecoverError('');
    setNotice('');
    try {
      await recoverStation(station.id);
      setNotice(`${station.name} recovered. It is inactive until you activate it.`);
      refresh();
      onRecovered();
    } catch (err) {
      setRecoverError(err instanceof Error ? err.message : 'Failed to recover station');
    } finally {
      setRecoveringId(null);
    }
  }

  const columns = useMemo<DataTableColumn<Station>[]>(
    () => [
      { key: 'station', header: 'Station', render: (station) => <StationCell station={station} /> },
      {
        key: 'location',
        header: 'Location',
        className: 'max-w-[240px]',
        render: (station) => <EntityCell primary={station.address_line1} secondary={stationAddressNote(station)} />,
      },
      {
        key: 'lockers',
        header: 'Lockers',
        render: (station) => <span className="text-muted-foreground">{station.total_lockers}</span>,
      },
      {
        key: 'deleted',
        header: 'Deleted on',
        render: (station) => (
          <span className="text-muted-foreground">{station.deleted_at ? formatAddedDate(station.deleted_at) : '\u2014'}</span>
        ),
      },
      {
        key: 'actions',
        header: '',
        align: 'right',
        className: 'w-32',
        render: (station) =>
          canRecover ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={recoveringId !== null}
              aria-label={`Recover ${station.name}`}
              onClick={() => void handleRecover(station)}
            >
              {recoveringId === station.id ? 'Recovering\u2026' : 'Recover'}
            </Button>
          ) : null,
      },
    ],
    // handleRecover only uses state setters and props, so it is safe to leave out of the dependencies.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [recoveringId, canRecover],
  );

  return (
    <TableCard>
      <div className="flex flex-wrap items-center gap-3 border-b border-border p-4">
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold text-foreground">Deleted stations</h2>
          <p className="text-sm text-muted-foreground">Hidden from customers. Recover one to bring it back as inactive.</p>
        </div>
        <Input
          aria-label="Search deleted stations"
          placeholder="Search deleted stations"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          className="w-56"
        />
        <Button type="button" variant="outline" onClick={onBack}>
          Back to stations
        </Button>
      </div>

      {notice ? (
        <p role="status" className="border-b border-border px-4 py-2 text-sm font-medium text-foreground">
          {notice}
        </p>
      ) : null}
      {error || recoverError ? (
        <div className="p-4 pb-0">
          <ErrorBanner message={error || recoverError} />
        </div>
      ) : null}

      {loading ? (
        <div className="space-y-3 p-4">
          {[0, 1, 2, 3].map((row) => (
            <Skeleton key={row} className="h-12 w-full" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        stations.length === 0 ? (
          <EmptyState title="No deleted stations" description="Stations you move to deleted will appear here so you can recover them." />
        ) : (
          <EmptyState title="No deleted stations match" description="Try a different search." />
        )
      ) : (
        <DataTable ariaLabel="Deleted stations" columns={columns} rows={slice.items} rowKey={(station) => station.id} />
      )}
      <Pagination
        page={slice.page}
        pageCount={slice.pageCount}
        from={slice.from}
        to={slice.to}
        total={slice.total}
        onPageChange={setPage}
        itemLabel="deleted stations"
      />
    </TableCard>
  );
}
