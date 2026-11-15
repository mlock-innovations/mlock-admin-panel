'use client';

import { useSearchParams } from 'next/navigation';
import PageContainer from '@/components/layout/PageContainer';
import EmptyState from '@/components/shared/EmptyState';
import ErrorBanner from '@/components/shared/ErrorBanner';
import { Skeleton } from '@/components/ui/skeleton';
import { useUrlSelection } from '@/hooks/useUrlSelection';
import { STATION_QUERY_PARAM, readOpenId } from '@/utils/entity-links';
import { useLockers } from '../hooks/useLockers';
import { sortLockersByPosition } from '../lib/locker-display';
import { LockerDetailSheet } from './LockerDetailSheet';
import { LockerTile } from './LockerTile';
import { LockersFilterBar } from './LockersFilterBar';
import { LockersSummaryCards } from './LockersSummaryCards';

export function LockersView() {
  const searchParams = useSearchParams();
  const {
    stations,
    lockers,
    selectedStationId,
    statusFilter,
    filteredLockers,
    loadingStations,
    loadingLockers,
    error,
    setSelectedStationId,
    setStatusFilter,
    refresh,
  } = useLockers(readOpenId(searchParams.get(STATION_QUERY_PARAM)));
  const { selectedId: selectedLockerId, select: selectLocker, clear: clearLocker } = useUrlSelection();

  const noStations = !loadingStations && stations.length === 0;
  const sortedLockers = sortLockersByPosition(filteredLockers);

  return (
    <PageContainer>
      <h1 className="sr-only">Lockers</h1>

      {error ? <ErrorBanner message={error} /> : null}

      <LockersSummaryCards lockers={lockers} loading={loadingStations || loadingLockers} />

      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
        <LockersFilterBar
          stations={stations}
          loadingStations={loadingStations}
          selectedStationId={selectedStationId}
          onStationChange={setSelectedStationId}
          lockers={lockers}
          statusFilter={statusFilter}
          onStatusChange={setStatusFilter}
        />

        {loadingStations || loadingLockers ? (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-3 p-4">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((tile) => (
              <Skeleton key={tile} className="h-32 w-full rounded-xl" />
            ))}
          </div>
        ) : noStations ? (
          <EmptyState title="No stations yet" description="Create a station first, then add lockers to it." />
        ) : lockers.length === 0 ? (
          <EmptyState title="No lockers at this station" description="Add lockers from the station's Lockers tab." />
        ) : filteredLockers.length === 0 ? (
          <EmptyState title="No lockers with this status" description="Choose another status, or All, to see the rest." />
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-3 p-4">
            {sortedLockers.map((locker) => (
              <LockerTile
                key={locker.id}
                locker={locker}
                selected={locker.id === selectedLockerId}
                onSelect={() => (locker.id === selectedLockerId ? clearLocker() : selectLocker(locker.id))}
              />
            ))}
          </div>
        )}
      </div>

      {selectedLockerId ? <LockerDetailSheet key={selectedLockerId} lockerId={selectedLockerId} onClose={clearLocker} onChanged={refresh} /> : null}
    </PageContainer>
  );
}
