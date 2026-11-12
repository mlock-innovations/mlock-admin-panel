// ─── Station health ───────────────────────────────────────────────────────────
// One word per station for the Dashboard map: is it fine, does it need a look, is it
// not reporting, or is it simply switched off. Built on describeHeartbeat so the
// Stations page and the Dashboard always agree about whether a heartbeat is fresh.

import type { Station } from '../types/station.types';
import { describeHeartbeat } from './heartbeat';

export type StationHealth = 'healthy' | 'attention' | 'critical' | 'idle';

export type HealthInput = Pick<Station, 'status' | 'last_heartbeat_at' | 'maintenance_lockers'>;

export const HEALTH_LABEL: Record<StationHealth, string> = {
  healthy: 'Healthy',
  attention: 'Check soon',
  critical: 'Not reporting',
  idle: 'Inactive',
};

export function stationHealth(station: HealthInput, now: number = Date.now()): StationHealth {
  const status = station.status.trim().toLowerCase();

  // A station under maintenance is not expected to report, but someone should look at it.
  if (status === 'maintenance') return 'attention';
  // Anything that is not active (inactive, or a status we do not know) is simply idle.
  if (status !== 'active') return 'idle';

  const { tone } = describeHeartbeat(station.last_heartbeat_at, status, now);
  if (tone === 'danger') return 'critical';
  if (tone === 'success') return station.maintenance_lockers > 0 ? 'attention' : 'healthy';
  // A stale heartbeat, or a time we cannot read: we cannot confirm the station is fine.
  return 'attention';
}

export interface HealthCounts {
  healthy: number;
  attention: number;
  critical: number;
  idle: number;
  total: number;
}

export function countHealth(stations: readonly HealthInput[], now: number = Date.now()): HealthCounts {
  const counts: HealthCounts = { healthy: 0, attention: 0, critical: 0, idle: 0, total: stations.length };
  for (const station of stations) counts[stationHealth(station, now)] += 1;
  return counts;
}

// "28 healthy, 2 to check, 5 not reporting": only the states that exist, in a fixed order.
export function describeHealthCounts(counts: HealthCounts): string {
  if (counts.total === 0) return 'No stations yet';
  const parts: string[] = [];
  if (counts.healthy > 0) parts.push(`${counts.healthy} healthy`);
  if (counts.attention > 0) parts.push(`${counts.attention} to check`);
  if (counts.critical > 0) parts.push(`${counts.critical} not reporting`);
  if (counts.idle > 0) parts.push(`${counts.idle} inactive`);
  return parts.join(', ');
}
