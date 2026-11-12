'use client';

import { useState } from 'react';
import SectionCard from '@/components/shared/SectionCard';
import { Button } from '@/components/ui/button';
import { useCan } from '@/lib/use-can';
import { lockerColor, lockerPositionLabel, lockerSizeLabel } from '../../lib/locker-display';
import type { StationLocker } from '../../types/station.types';
import { AddLockerForm } from './AddLockerForm';

interface LockersTabProps {
  stationId: string;
  lockers: StationLocker[];
  selectedId: string | null;
  onSelect: (lockerId: string) => void;
  /** Called after a locker is created, so the station can reload. */
  onChanged: () => void;
  /** True for a demo station: its lockers are fixed, so adding one is not offered. */
  isDemoStation?: boolean;
}

// Every locker in the station as a tile. Clicking one opens its own detail panel.
export function LockersTab({ stationId, lockers, selectedId, onSelect, onChanged, isDemoStation = false }: LockersTabProps) {
  const [adding, setAdding] = useState(false);
  const canAddLocker = useCan('lockers.change') && !isDemoStation;

  return (
    <SectionCard
      title={`Lockers (${lockers.length})`}
      action={
        adding || !canAddLocker ? null : (
          <Button type="button" size="sm" variant="outline" onClick={() => setAdding(true)}>
            Add locker
          </Button>
        )
      }
    >
      {adding ? (
        <div className="mb-4 rounded-xl border border-border bg-muted/30 p-4">
          <AddLockerForm
            stationId={stationId}
            onCancel={() => setAdding(false)}
            onCreated={() => {
              setAdding(false);
              onChanged();
            }}
          />
        </div>
      ) : null}

      {lockers.length === 0 ? (
        <p className="text-sm text-muted-foreground">{canAddLocker ? 'No lockers yet. Add the first one.' : 'No lockers yet.'}</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {lockers.map((locker) => {
            const color = lockerColor(locker.status);
            const position = lockerPositionLabel(locker.row_position, locker.column_position);
            return (
              <li key={locker.id}>
                <button
                  type="button"
                  aria-pressed={locker.id === selectedId}
                  onClick={() => onSelect(locker.id)}
                  className="w-full rounded-xl border border-border bg-card p-3 text-left shadow-xs transition-all hover:-translate-y-px hover:bg-accent hover:shadow-sm focus-visible:ring-2 focus-visible:ring-ring aria-pressed:border-ring aria-pressed:bg-accent"
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-foreground">{locker.locker_number}</span>
                    <span aria-hidden className="size-2 rounded-full" style={{ background: color }} />
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">{lockerSizeLabel(locker.size)}</span>
                  {position ? <span className="block text-xs text-muted-foreground">{position}</span> : null}
                  <span
                    className="mt-2 inline-flex rounded-md px-1.5 py-0.5 text-[11px] font-medium capitalize"
                    style={{ background: `color-mix(in srgb, ${color} 14%, transparent)`, color }}
                  >
                    {locker.status}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </SectionCard>
  );
}
