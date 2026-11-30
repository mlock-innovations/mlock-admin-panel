import { STATION_STATUSES, type StationStatus } from '@/utils/constants';
import type { Station } from '../types/station.types';

export type StatusFilter = 'all' | StationStatus;

function isStationStatus(value: string): value is StationStatus {
  return (STATION_STATUSES as readonly string[]).includes(value);
}

function searchableText(station: Station): string {
  return [
    station.name,
    station.city,
    station.area,
    station.address_line1,
    station.address_line2,
    station.landmark,
    station.pincode,
  ]
    .filter((part): part is string => typeof part === 'string' && part !== '')
    .join(' ')
    .toLowerCase();
}

export function filterStations(stations: readonly Station[], status: StatusFilter, query: string): Station[] {
  const needle = query.trim().toLowerCase();
  return stations.filter(
    (station) =>
      (status === 'all' || station.status === status) &&
      (needle === '' || searchableText(station).includes(needle)),
  );
}

export function countByStatus(stations: readonly Station[]): Record<StatusFilter, number> {
  const counts: Record<StatusFilter, number> = {
    all: stations.length,
    active: 0,
    inactive: 0,
    maintenance: 0,
    decommissioned: 0,
  };
  for (const station of stations) {
    if (isStationStatus(station.status)) counts[station.status] += 1;
  }
  return counts;
}
