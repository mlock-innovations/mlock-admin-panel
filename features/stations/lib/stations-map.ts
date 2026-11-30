import type { Station } from '../types/station.types';

export interface MapPin {
  id: string;
  name: string;
  city: string;
  status: string;
  latitude: number;
  longitude: number;
}

export interface CityOption {
  key: string;
  label: string;
  count: number;
}

export const ALL_CITIES = 'all';

export type MapView =
  | { kind: 'default' }
  | { kind: 'point'; center: [number, number] }
  | { kind: 'bounds'; southWest: [number, number]; northEast: [number, number] };

function hasUsableCoordinates(station: Station): station is Station & { latitude: number; longitude: number } {
  const { latitude, longitude } = station;
  return (
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 &&
    Math.abs(longitude) <= 180 &&
    !(latitude === 0 && longitude === 0)
  );
}

// Only stations with real coordinates become pins. Missing, impossible or 0,0 positions are left out.
export function toMapPins(
  stations: readonly Station[],
  statusOf: (station: Station) => string = (station) => station.status,
): MapPin[] {
  return stations.filter(hasUsableCoordinates).map((station) => ({
    id: station.id,
    name: station.name,
    city: station.city,
    status: statusOf(station),
    latitude: station.latitude,
    longitude: station.longitude,
  }));
}

// The cities that have stations, with counts. "Indore" and "indore " are one city.
export function cityOptions(stations: readonly Station[]): CityOption[] {
  const groups = new Map<string, CityOption>();
  for (const station of stations) {
    const label = station.city.trim();
    if (label === '') continue;
    const key = label.toLowerCase();
    const existing = groups.get(key);
    if (existing) existing.count += 1;
    else groups.set(key, { key, label, count: 1 });
  }
  return [...groups.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

export function stationsInCity(stations: readonly Station[], cityKey: string): Station[] {
  if (cityKey === ALL_CITIES) return [...stations];
  return stations.filter((station) => station.city.trim().toLowerCase() === cityKey);
}

// Where the map should look to show these pins.
export function mapViewFor(pins: readonly MapPin[]): MapView {
  if (pins.length === 0) return { kind: 'default' };
  let south = Infinity;
  let north = -Infinity;
  let west = Infinity;
  let east = -Infinity;
  for (const pin of pins) {
    south = Math.min(south, pin.latitude);
    north = Math.max(north, pin.latitude);
    west = Math.min(west, pin.longitude);
    east = Math.max(east, pin.longitude);
  }
  if (south === north && west === east) return { kind: 'point', center: [south, west] };
  return { kind: 'bounds', southWest: [south, west], northEast: [north, east] };
}

function sameCoordinate(a: readonly [number, number], b: readonly [number, number]): boolean {
  return a[0] === b[0] && a[1] === b[1];
}

// True when two views would put the camera in the same place. A refresh that moved no pin
// then leaves the camera alone, so it does not undo a zoom the person chose.
export function sameMapView(a: MapView, b: MapView): boolean {
  if (a.kind === 'default') return b.kind === 'default';
  if (a.kind === 'point') return b.kind === 'point' && sameCoordinate(a.center, b.center);
  return b.kind === 'bounds' && sameCoordinate(a.southWest, b.southWest) && sameCoordinate(a.northEast, b.northEast);
}
