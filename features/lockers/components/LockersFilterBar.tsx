'use client';

import { useMemo } from 'react';
import FilterChips from '@/components/shared/FilterChips';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { buildLockerStatusChips } from '../lib/locker-display';
import type { Locker, StationOption } from '../types/locker.types';

interface LockersFilterBarProps {
  stations: StationOption[];
  loadingStations: boolean;
  selectedStationId: string;
  onStationChange: (stationId: string) => void;
  /** All the lockers of the selected station, so the chips can show how many have each status. */
  lockers: Locker[];
  statusFilter: string;
  onStatusChange: (status: string) => void;
}

// Picks the station whose lockers are shown, and narrows them by status.
export function LockersFilterBar({
  stations,
  loadingStations,
  selectedStationId,
  onStationChange,
  lockers,
  statusFilter,
  onStatusChange,
}: LockersFilterBarProps) {
  const chips = useMemo(() => buildLockerStatusChips(lockers), [lockers]);

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-border p-4">
      <label className="flex items-center gap-2 text-xs text-muted-foreground">
        Station
        <Select value={selectedStationId} onValueChange={onStationChange} disabled={loadingStations || stations.length === 0}>
          <SelectTrigger aria-label="Station" className="w-64">
            <SelectValue placeholder={loadingStations ? 'Loading stations\u2026' : 'Select a station'} />
          </SelectTrigger>
          <SelectContent>
            {stations.map((station) => (
              <SelectItem key={station.id} value={station.id}>
                {station.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </label>
      <FilterChips ariaLabel="Filter lockers by status" options={chips} value={statusFilter} onChange={onStatusChange} />
    </div>
  );
}
