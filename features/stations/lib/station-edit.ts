import type { StationEditPayload } from '../api/stations.api';
import type { Station } from '../types/station.types';

// The text boxes in the edit form. Each one is a plain string field on the station.
export type TextField =
  | 'name'
  | 'address_line1'
  | 'address_line2'
  | 'area'
  | 'city'
  | 'state'
  | 'pincode'
  | 'landmark'
  | 'contact_phone'
  | 'wifi_ssid'
  | 'wifi_password';

// The starting values of the edit form. Empty values become empty strings so the boxes are never uncontrolled.
export function formFromStation(station: Station): StationEditPayload {
  return {
    name: station.name,
    address_line1: station.address_line1,
    address_line2: station.address_line2 ?? '',
    city: station.city,
    state: station.state,
    pincode: station.pincode,
    landmark: station.landmark ?? '',
    area: station.area ?? '',
    contact_phone: station.contact_phone ?? '',
    wifi_ssid: station.wifi_ssid ?? '',
    wifi_password: station.wifi_password ?? '',
    is_indoor: station.is_indoor,
  };
}

export function coordinateText(value: number | undefined): string {
  return value === undefined ? '' : String(value);
}

export type CoordinateResult = { latitude: number; longitude: number } | { error: string };

function parseWithin(text: string, limit: number): number | null {
  if (text.trim() === '') return null;
  const value = Number(text.trim());
  return Number.isFinite(value) && Math.abs(value) <= limit ? value : null;
}

// Checks the two coordinate boxes. Returns the numbers, or a plain-language problem.
export function parseCoordinates(latitude: string, longitude: string): CoordinateResult {
  const lat = parseWithin(latitude, 90);
  if (lat === null) return { error: 'Latitude must be a number between -90 and 90.' };
  const lng = parseWithin(longitude, 180);
  if (lng === null) return { error: 'Longitude must be a number between -180 and 180.' };
  return { latitude: lat, longitude: lng };
}
