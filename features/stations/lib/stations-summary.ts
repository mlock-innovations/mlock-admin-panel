import { percentOf } from '@/lib/percent';
import type { Station } from '../types/station.types';
import { describeHeartbeat } from './heartbeat';

export interface StationsSummary {
  total: number;
  active: number;
  inactive: number;
  maintenance: number;
  lockersTotal: number;
  lockersOccupied: number;
  lockersPercent: number;
  /** Active stations whose heartbeat is late or missing. */
  needsAttention: number;
  cityCount: number;
}

export function summarizeStations(stations: readonly Station[], now: number = Date.now()): StationsSummary {
  let active = 0;
  let inactive = 0;
  let maintenance = 0;
  let lockersTotal = 0;
  let lockersOccupied = 0;
  let needsAttention = 0;
  const cities = new Set<string>();

  for (const station of stations) {
    if (station.status === 'active') active += 1;
    if (station.status === 'inactive') inactive += 1;
    if (station.status === 'maintenance') maintenance += 1;
    lockersTotal += station.total_lockers;
    lockersOccupied += station.occupied_lockers;
    const city = station.city.trim().toLowerCase();
    if (city !== '') cities.add(city);
    if (station.status === 'active') {
      const { tone } = describeHeartbeat(station.last_heartbeat_at, station.status, now);
      if (tone === 'warning' || tone === 'danger') needsAttention += 1;
    }
  }

  return {
    total: stations.length,
    active,
    inactive,
    maintenance,
    lockersTotal,
    lockersOccupied,
    lockersPercent: percentOf(lockersOccupied, lockersTotal),
    needsAttention,
    cityCount: cities.size,
  };
}
