import type { Tone } from '@/components/shared/tone';
import type { Station } from '../types/station.types';
import { occupancyTone } from './station-display';

export interface LockerSummary {
  total: number;
  available: number;
  occupied: number;
  maintenance: number;
  /** Whole number from 0 to 100. Zero when the station has no lockers. */
  percent: number;
  tone: Tone;
}

type LockerCounts = Pick<Station, 'total_lockers' | 'available_lockers' | 'occupied_lockers' | 'maintenance_lockers'>;

export function summarizeLockers(station: LockerCounts): LockerSummary {
  const total = station.total_lockers;
  const occupied = station.occupied_lockers;
  const raw = total > 0 ? Math.round((occupied / total) * 100) : 0;
  const percent = Math.min(100, Math.max(0, raw));
  return {
    total,
    available: station.available_lockers,
    occupied,
    maintenance: station.maintenance_lockers,
    percent,
    tone: occupancyTone(percent),
  };
}
