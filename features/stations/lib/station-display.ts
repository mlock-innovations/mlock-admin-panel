import type { StatusVariant } from '@/components/shared/StatusBadge';
import type { Tone } from '@/components/shared/tone';
import type { Station } from '../types/station.types';

export function stationStatusVariant(status: string): StatusVariant {
  if (status === 'active') return 'active';
  if (status === 'maintenance') return 'warning';
  return 'inactive';
}

// The bar turns amber above 50% full and red above 80%.
export function occupancyTone(percent: number): Tone {
  if (percent > 80) return 'danger';
  if (percent > 50) return 'warning';
  return 'success';
}

// "Area, City" for the second line under a station's name.
export function stationSubtitle(station: Pick<Station, 'area' | 'city'>): string {
  return [station.area, station.city].filter((part): part is string => typeof part === 'string' && part !== '').join(', ');
}

// The colour a station's icon tile gets, by status.
export function stationTone(status: string): Tone {
  if (status === 'active') return 'success';
  if (status === 'maintenance') return 'warning';
  if (status === 'decommissioned') return 'danger';
  return 'neutral';
}

// Landmark and pincode for the second line under a street address.
export function stationAddressNote(station: Pick<Station, 'landmark' | 'pincode'>): string {
  return [station.landmark, station.pincode].filter((part): part is string => typeof part === 'string' && part !== '').join(' · ');
}

// "15 Mar 2026". A dash when the date cannot be read.
export function formatAddedDate(iso: string, timeZone?: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone });
}

// "Indoor" or "Outdoor". Nothing when the value is missing, so a gap in the data is never shown as a fact.
export function stationTypeLabel(station: { is_indoor?: boolean | null }): 'Indoor' | 'Outdoor' | null {
  if (station.is_indoor === true) return 'Indoor';
  if (station.is_indoor === false) return 'Outdoor';
  return null;
}
