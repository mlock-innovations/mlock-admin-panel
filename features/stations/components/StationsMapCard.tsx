'use client';

import { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import EmptyState from '@/components/shared/EmptyState';
import { Skeleton } from '@/components/ui/skeleton';
import { countHealth, describeHealthCounts, HEALTH_LABEL, stationHealth } from '../lib/station-health';
import { ALL_CITIES, cityOptions, mapViewFor, sameMapView, stationsInCity, toMapPins } from '../lib/stations-map';
import type { Station } from '../types/station.types';
import { CitySelect } from './CitySelect';
import { StationsMap } from './StationsMap';

interface StationsMapCardProps {
  stations: Station[];
  loading: boolean;
  selectedId: string | null;
  onSelect: (stationId: string) => void;
  // Leave out to show no hide button (for example on the Dashboard).
  onHide?: () => void;
  // 'status' colours the pins by station status (the Stations page). 'health' colours them by health (the Dashboard).
  colorBy?: 'status' | 'health';
}

const LEGEND = [
  { label: 'Active', color: 'var(--c-success)' },
  { label: 'Maintenance', color: 'var(--c-warning)' },
  { label: 'Inactive', color: 'var(--c-text-faint)' },
];

const HEALTH_LEGEND = [
  { label: HEALTH_LABEL.healthy, color: 'var(--c-success)' },
  { label: HEALTH_LABEL.attention, color: 'var(--c-warning)' },
  { label: HEALTH_LABEL.critical, color: 'var(--c-danger)' },
  { label: HEALTH_LABEL.idle, color: 'var(--c-text-faint)' },
];

export function StationsMapCard({ stations, loading, selectedId, onSelect, onHide, colorBy = 'status' }: StationsMapCardProps) {
  const [city, setCity] = useState(ALL_CITIES);
  const options = useMemo(() => cityOptions(stations), [stations]);
  // If the chosen city disappears (for example after a refresh), fall back to all cities.
  const activeCity = city === ALL_CITIES || options.some((option) => option.key === city) ? city : ALL_CITIES;
  const scoped = useMemo(() => stationsInCity(stations, activeCity), [stations, activeCity]);
  const byHealth = colorBy === 'health';
  const pins = useMemo(
    () => toMapPins(scoped, byHealth ? (station) => stationHealth(station) : undefined),
    [scoped, byHealth],
  );
  // Keep the same view object while the pins stay where they are, so a refresh does not move the camera.
  const nextView = useMemo(() => mapViewFor(pins), [pins]);
  const [view, setView] = useState(nextView);
  if (!sameMapView(view, nextView)) setView(nextView);
  const missing = scoped.length - pins.length;
  const healthSummary = useMemo(() => describeHealthCounts(countHealth(scoped)), [scoped]);
  const legend = byHealth ? HEALTH_LEGEND : LEGEND;

  return (
    <section aria-label="Station map" className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border p-4">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Station map</h2>
          <p className="text-xs text-muted-foreground">
            {byHealth ? healthSummary : `${pins.length} station${pins.length !== 1 ? 's' : ''} on the map`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <CitySelect options={options} value={activeCity} total={stations.length} onChange={setCity} />
          {onHide ? (
            <button
              type="button"
              aria-label="Hide map"
              onClick={onHide}
              className="inline-flex size-9 items-center justify-center rounded-lg border border-border text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-4" />
            </button>
          ) : null}
        </div>
      </div>

      {loading ? (
        <Skeleton className="h-[320px] w-full rounded-none" />
      ) : pins.length === 0 ? (
        <EmptyState title="No stations on the map" description="Stations need saved coordinates to appear here." />
      ) : (
        <StationsMap
          pins={pins}
          view={view}
          selectedId={selectedId}
          onSelectPin={onSelect}
          className="isolate h-[320px] w-full"
        />
      )}

      <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 border-t border-border px-4 py-3 text-xs text-muted-foreground">
        {legend.map((item) => (
          <span key={item.label} className="inline-flex items-center gap-1.5">
            <span aria-hidden className="size-2 rounded-full" style={{ background: item.color }} />
            {item.label}
          </span>
        ))}
        {missing > 0 ? (
          <span className="ml-auto">
            {missing} station{missing !== 1 ? 's have' : ' has'} no coordinates
          </span>
        ) : null}
      </div>
    </section>
  );
}
