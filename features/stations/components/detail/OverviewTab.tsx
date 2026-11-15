'use client';

import { useMemo } from 'react';
import DetailList from '@/components/shared/DetailList';
import SectionCard from '@/components/shared/SectionCard';
import ToneTag from '@/components/shared/ToneTag';
import { cn } from '@/lib/utils';
import { DAYS, dayKeyFor, formatDayHours } from '../../lib/station-hours';
import { formatAddedDate } from '../../lib/station-display';
import { mapViewFor, toMapPins } from '../../lib/stations-map';
import type { Station } from '../../types/station.types';
import { StationsMap } from '../StationsMap';

const DASH = '\u2014';
const NO_OP = (): void => undefined;

// The Overview tab: where the station is, when it is open, and what it offers.
export function OverviewTab({ station }: { station: Station }) {
  const pins = useMemo(() => toMapPins([station]), [station]);
  const view = useMemo(() => mapViewFor(pins), [pins]);
  const amenities = station.amenities ?? [];
  const today = dayKeyFor(new Date());
  const coordinates =
    typeof station.latitude === 'number' && typeof station.longitude === 'number'
      ? `${station.latitude.toFixed(6)}, ${station.longitude.toFixed(6)}`
      : null;

  return (
    <div className="space-y-4">
      <SectionCard title="Location" action={coordinates ? <span className="text-xs text-muted-foreground">{coordinates}</span> : null}>
        {pins.length > 0 ? (
          <StationsMap
            pins={pins}
            view={view}
            selectedId={station.id}
            onSelectPin={NO_OP}
            className="isolate mb-4 h-56 w-full overflow-hidden rounded-xl border border-border"
          />
        ) : (
          <p className="mb-4 text-sm text-muted-foreground">No coordinates saved for this station.</p>
        )}
        <DetailList
          items={[
            { label: 'City', value: [station.city, station.state].filter(Boolean).join(', ') || DASH },
            { label: 'Added', value: formatAddedDate(station.created_at) },
          ]}
        />
      </SectionCard>

      <div className="grid gap-4 md:grid-cols-2">
        <SectionCard title="Operating hours">
          <dl className="space-y-1.5 text-sm">
            {DAYS.map(([key, label]) => (
              <div key={key} className={cn('-mx-2 flex justify-between gap-4 rounded-md px-2 py-1', key === today && 'bg-accent font-medium')}>
                <dt className={key === today ? 'text-foreground' : 'text-muted-foreground'}>
                  {label}
                  {key === today ? <span className="ml-2 rounded bg-primary/10 px-1.5 py-0.5 text-[11px] text-primary">Today</span> : null}
                </dt>
                <dd className="text-foreground">{formatDayHours(station.operating_hours?.[key])}</dd>
              </div>
            ))}
          </dl>
        </SectionCard>

        <SectionCard title="Amenities">
          {amenities.length === 0 ? (
            <p className="text-sm text-muted-foreground">None set.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {amenities.map((amenity) => (
                <ToneTag key={amenity.code} tone="neutral">
                  {amenity.display_name}
                </ToneTag>
              ))}
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
