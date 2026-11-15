import { describe, expect, it } from 'vitest';
import { pinClassName } from '../../features/stations/lib/map-pin-style';
import { sameMapView, toMapPins, type MapView } from '../../features/stations/lib/stations-map';
import type { Station } from '../../features/stations/types/station.types';

function station(overrides: Partial<Station> = {}): Station {
  return {
    id: 'station-1',
    name: 'Vijay Nagar',
    city: 'Indore',
    state: 'Madhya Pradesh',
    status: 'active',
    address_line1: '1 Test St',
    address_line2: null,
    pincode: '452001',
    area: null,
    landmark: null,
    contact_phone: null,
    wifi_ssid: null,
    wifi_password: null,
    is_indoor: false,
    mqtt_client_id: null,
    total_lockers: 0,
    available_lockers: 0,
    occupied_lockers: 0,
    maintenance_lockers: 0,
    last_heartbeat_at: null,
    created_at: '2026-10-01T00:00:00.000Z',
    latitude: 22.7196,
    longitude: 75.8577,
    ...overrides,
  };
}

describe('toMapPins pin status', () => {
  it('uses the station status by default', () => {
    const pins = toMapPins([station({ status: 'maintenance' })]);
    expect(pins[0]?.status).toBe('maintenance');
  });

  it('uses the status the caller works out for each station', () => {
    const pins = toMapPins([station()], () => 'healthy');
    expect(pins[0]?.status).toBe('healthy');
  });

  it('still leaves out stations without coordinates', () => {
    const pins = toMapPins(
      [station({ id: 'a' }), station({ id: 'b', latitude: undefined, longitude: undefined })],
      () => 'critical',
    );
    expect(pins).toHaveLength(1);
    expect(pins[0]).toMatchObject({ id: 'a', status: 'critical' });
  });
});

describe('sameMapView', () => {
  it('treats two default views as the same', () => {
    expect(sameMapView({ kind: 'default' }, { kind: 'default' })).toBe(true);
  });

  it('compares the centre of a point view', () => {
    expect(sameMapView({ kind: 'point', center: [22.7, 75.8] }, { kind: 'point', center: [22.7, 75.8] })).toBe(true);
    expect(sameMapView({ kind: 'point', center: [22.7, 75.8] }, { kind: 'point', center: [22.7, 75.9] })).toBe(false);
  });

  it('compares both corners of a bounds view', () => {
    const bounds = (southWest: [number, number], northEast: [number, number]): MapView => ({
      kind: 'bounds',
      southWest,
      northEast,
    });
    const base = bounds([22.6, 75.7], [22.8, 75.9]);
    expect(sameMapView(base, bounds([22.6, 75.7], [22.8, 75.9]))).toBe(true);
    expect(sameMapView(base, bounds([22.6, 75.7], [22.8, 76.0]))).toBe(false);
    expect(sameMapView(base, bounds([22.5, 75.7], [22.8, 75.9]))).toBe(false);
  });

  it('says views of different kinds are not the same', () => {
    expect(sameMapView({ kind: 'default' }, { kind: 'point', center: [22.7, 75.8] })).toBe(false);
    expect(sameMapView({ kind: 'point', center: [22.7, 75.8] }, { kind: 'default' })).toBe(false);
  });
});

describe('pinClassName', () => {
  it('knows the four health states', () => {
    expect(pinClassName('healthy', false)).toBe('mlock-pin mlock-pin--healthy');
    expect(pinClassName('attention', false)).toBe('mlock-pin mlock-pin--attention');
    expect(pinClassName('critical', true)).toBe('mlock-pin mlock-pin--critical mlock-pin--selected');
    expect(pinClassName('idle', false)).toBe('mlock-pin mlock-pin--idle');
  });

  it('keeps the status classes, and falls back for anything unknown', () => {
    expect(pinClassName('active', false)).toBe('mlock-pin mlock-pin--active');
    expect(pinClassName('bogus', false)).toBe('mlock-pin mlock-pin--other');
  });
});
