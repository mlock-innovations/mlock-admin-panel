import { describe, it, expect } from 'vitest';
import { countByStatus, filterStations } from '@/features/stations/lib/stations-filter';
import type { Station } from '@/features/stations/types/station.types';

function makeStation(overrides: Partial<Station>): Station {
  return {
    id: 'id',
    name: 'Station',
    city: 'Indore',
    state: 'MP',
    status: 'active',
    address_line1: 'Street 1',
    address_line2: null,
    pincode: '452001',
    area: null,
    landmark: null,
    contact_phone: null,
    wifi_ssid: null,
    wifi_password: null,
    is_indoor: true,
    mqtt_client_id: null,
    total_lockers: 0,
    available_lockers: 0,
    occupied_lockers: 0,
    maintenance_lockers: 0,
    last_heartbeat_at: null,
    created_at: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

const stations: Station[] = [
  makeStation({ id: '1', name: 'Vijay Nagar Hub', status: 'active', area: 'Vijay Nagar' }),
  makeStation({ id: '2', name: 'Palasia Point', status: 'inactive', area: 'Palasia', city: 'Indore' }),
  makeStation({ id: '3', name: 'Airport Lounge', status: 'maintenance', city: 'Bhopal' }),
];

describe('filterStations', () => {
  it('returns everything for all with an empty search', () => {
    expect(filterStations(stations, 'all', '')).toHaveLength(3);
  });
  it('filters by status', () => {
    expect(filterStations(stations, 'inactive', '').map((s) => s.id)).toEqual(['2']);
  });
  it('searches the name without caring about case', () => {
    expect(filterStations(stations, 'all', 'AIRPORT').map((s) => s.id)).toEqual(['3']);
  });
  it('searches the area and the city', () => {
    expect(filterStations(stations, 'all', 'palasia').map((s) => s.id)).toEqual(['2']);
    expect(filterStations(stations, 'all', 'bhopal').map((s) => s.id)).toEqual(['3']);
  });
  it('trims the search text', () => {
    expect(filterStations(stations, 'all', '  hub  ').map((s) => s.id)).toEqual(['1']);
  });
  it('combines status and search', () => {
    expect(filterStations(stations, 'active', 'palasia')).toEqual([]);
    expect(filterStations(stations, 'inactive', 'palasia').map((s) => s.id)).toEqual(['2']);
  });
  it('returns an empty list when nothing matches', () => {
    expect(filterStations(stations, 'all', 'zzz')).toEqual([]);
  });
});

describe('countByStatus', () => {
  it('counts each status and the total', () => {
    expect(countByStatus(stations)).toEqual({ all: 3, active: 1, inactive: 1, maintenance: 1, decommissioned: 0 });
  });
  it('counts an unknown status only in the total', () => {
    const odd = [...stations, makeStation({ id: '4', status: 'weird' })];
    expect(countByStatus(odd)).toEqual({ all: 4, active: 1, inactive: 1, maintenance: 1, decommissioned: 0 });
  });
});
