'use client';

import { useCallback, useState } from 'react';
import PageContainer from '@/components/layout/PageContainer';
import ErrorBanner from '@/components/shared/ErrorBanner';
import { Button } from '@/components/ui/button';
import { useStations } from '../hooks/useStations';
import { AddStationPanel } from './AddStationPanel';
import { DeletedStations } from './DeletedStations';
import { StationDetailSheet } from './detail/StationDetailSheet';
import { StationsList } from './StationsList';
import { StationsMapCard } from './StationsMapCard';
import { StationsSummary } from './StationsSummary';
import { useUrlSelection } from '@/hooks/useUrlSelection';
import { useCan } from '@/lib/use-can';

export function StationsView() {
  const { stations, loading, error, refresh } = useStations();
  const canChangeStations = useCan('stations.change');
  const { selectedId, select, clear } = useUrlSelection();
  const [isAdding, setIsAdding] = useState(false);
  const [showMap, setShowMap] = useState(true);
  const [showDeleted, setShowDeleted] = useState(false);
  const handleSelect = useCallback((stationId: string) => select(stationId), [select]);

  return (
    <PageContainer>
      <h1 className="sr-only">Stations</h1>

      {error ? <ErrorBanner message={error} /> : null}

      <div className="mb-6">
        <StationsSummary stations={stations} loading={loading} />
      </div>

      {showDeleted ? (
        <DeletedStations onBack={() => setShowDeleted(false)} onRecovered={refresh} />
      ) : (
        <div className={showMap ? 'grid gap-6 2xl:grid-cols-[minmax(0,1fr)_440px] 2xl:items-start' : ''}>
          {showMap ? (
            <div className="2xl:sticky 2xl:top-6 2xl:order-last">
              <StationsMapCard
                stations={stations}
                loading={loading}
                selectedId={selectedId}
                onSelect={handleSelect}
                onHide={() => setShowMap(false)}
              />
            </div>
          ) : null}
          <div className="min-w-0">
            <StationsList
              stations={stations}
              loading={loading}
              selectedId={selectedId}
              onSelect={handleSelect}
              actions={
                <div className="flex items-center gap-2">
                  <Button variant="outline" onClick={() => setShowDeleted(true)}>
                    Deleted
                  </Button>
                  <Button variant="outline" aria-pressed={showMap} onClick={() => setShowMap((value) => !value)}>
                    {showMap ? 'Hide map' : 'Show map'}
                  </Button>
                  {canChangeStations ? <Button onClick={() => setIsAdding(true)}>Add Station</Button> : null}
                </div>
              }
            />
          </div>
        </div>
      )}

      {selectedId && (
        <StationDetailSheet stationId={selectedId} onClose={clear} onStatusChanged={refresh} />
      )}

      {isAdding && <AddStationPanel onClose={() => setIsAdding(false)} onCreated={refresh} />}
    </PageContainer>
  );
}
