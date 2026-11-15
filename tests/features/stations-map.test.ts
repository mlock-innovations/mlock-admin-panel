import { describe, it, expect } from 'vitest';
import {
  ALL_CITIES,
  cityOptions,
  mapViewFor,
  stationsInCity,
  toMapPins,
  type MapPin,
} from '@/features/stations/lib/stations-map';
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

function makePin(latitude: number, longitude: number): MapPin {
  return { id: `${latitude},${longitude}`, name: 'Pin', city: 'Indore', status: 'active', latitude, longitude };
}

describe('toMapPins', () => {
  it('keeps stations with real coordinates', () => {
    const pins = toMapPins([makeStation({ id: 'a', latitude: 22.72, longitude: 75.86 })]);
    expect(pins).toEqual([{ id: 'a', name: 'Station', city: 'Indore', status: 'active', latitude: 22.72, longitude: 75.86 }]);
  });
  it('drops stations without coordinates', () => {
    expect(toMapPins([makeStation({}), makeStation({ latitude: 22.7 })])).toEqual([]);
  });
  it('drops impossible coordinates and not-a-number values', () => {
    expect(toMapPins([
      makeStation({ latitude: 95, longitude: 75 }),
      makeStation({ latitude: 22, longitude: 200 }),
      makeStation({ latitude: Number.NaN, longitude: 75 }),
    ])).toEqual([]);
  });
  it('drops the 0,0 position that means "unknown"', () => {
    expect(toMapPins([makeStation({ latitude: 0, longitude: 0 })])).toEqual([]);
  });
});

describe('cityOptions', () => {
  it('groups cities ignoring case and spaces, with counts', () => {
    const options = cityOptions([
      makeStation({ city: 'Indore' }),
      makeStation({ city: ' indore ' }),
      makeStation({ city: 'Dewas' }),
    ]);
    expect(options).toEqual([
      { key: 'indore', label: 'Indore', count: 2 },
      { key: 'dewas', label: 'Dewas', count: 1 },
    ]);
  });
  it('ignores blank cities', () => {
    expect(cityOptions([makeStation({ city: '  ' })])).toEqual([]);
  });
  it('sorts by count, then by name', () => {
    const options = cityOptions([
      makeStation({ city: 'Ujjain' }),
      makeStation({ city: 'Dewas' }),
      makeStation({ city: 'Indore' }),
      makeStation({ city: 'Indore' }),
    ]);
    expect(options.map((o) => o.label)).toEqual(['Indore', 'Dewas', 'Ujjain']);
  });
});

describe('stationsInCity', () => {
  const stations = [makeStation({ id: '1', city: 'Indore' }), makeStation({ id: '2', city: 'Dewas' })];
  it('returns everything for all cities', () => {
    expect(stationsInCity(stations, ALL_CITIES)).toHaveLength(2);
  });
  it('returns only the chosen city', () => {
    expect(stationsInCity(stations, 'dewas').map((s) => s.id)).toEqual(['2']);
  });
});

describe('mapViewFor', () => {
  it('uses the default view when there are no pins', () => {
    expect(mapViewFor([])).toEqual({ kind: 'default' });
  });
  it('centres on a single pin', () => {
    expect(mapViewFor([makePin(22.7, 75.8)])).toEqual({ kind: 'point', center: [22.7, 75.8] });
  });
  it('centres on pins that share one position', () => {
    expect(mapViewFor([makePin(22.7, 75.8), makePin(22.7, 75.8)])).toEqual({ kind: 'point', center: [22.7, 75.8] });
  });
  it('covers all pins with bounds', () => {
    expect(mapViewFor([makePin(22.7, 75.8), makePin(22.9, 75.7), makePin(22.6, 76.0)])).toEqual({
      kind: 'bounds',
      southWest: [22.6, 75.7],
      northEast: [22.9, 76.0],
    });
  });
});
