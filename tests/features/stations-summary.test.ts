import { describe, it, expect } from 'vitest';
import { summarizeStations } from '@/features/stations/lib/stations-summary';
import { stationTone } from '@/features/stations/lib/station-display';
import type { Station } from '@/features/stations/types/station.types';

const NOW = Date.parse('2026-10-13T12:00:00Z');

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

describe('summarizeStations', () => {
  it('is all zeros for an empty list', () => {
    expect(summarizeStations([], NOW)).toEqual({
      total: 0, active: 0, inactive: 0, maintenance: 0,
      lockersTotal: 0, lockersOccupied: 0, lockersPercent: 0, needsAttention: 0, cityCount: 0,
    });
  });
  it('counts stations by status', () => {
    const s = summarizeStations([
      makeStation({ status: 'active' }),
      makeStation({ status: 'inactive' }),
      makeStation({ status: 'inactive' }),
      makeStation({ status: 'maintenance' }),
    ], NOW);
    expect([s.total, s.active, s.inactive, s.maintenance]).toEqual([4, 1, 2, 1]);
  });
  it('adds up lockers and the occupancy percent', () => {
    const s = summarizeStations([
      makeStation({ total_lockers: 10, occupied_lockers: 3 }),
      makeStation({ total_lockers: 10, occupied_lockers: 2 }),
    ], NOW);
    expect([s.lockersTotal, s.lockersOccupied, s.lockersPercent]).toEqual([20, 5, 25]);
  });
  it('flags only active stations that are late or have never reported', () => {
    const fresh = new Date(NOW - 60000).toISOString();
    const s = summarizeStations([
      makeStation({ status: 'active', last_heartbeat_at: null }),
      makeStation({ status: 'active', last_heartbeat_at: fresh }),
      makeStation({ status: 'inactive', last_heartbeat_at: null }),
      makeStation({ status: 'maintenance', last_heartbeat_at: null }),
    ], NOW);
    expect(s.needsAttention).toBe(1);
  });
  it('counts distinct cities ignoring case and blanks', () => {
    const s = summarizeStations([
      makeStation({ city: 'Indore' }),
      makeStation({ city: ' indore ' }),
      makeStation({ city: 'Bhopal' }),
      makeStation({ city: '' }),
    ], NOW);
    expect(s.cityCount).toBe(2);
  });
});

describe('stationTone', () => {
  it('colours a station by its status', () => {
    expect(stationTone('active')).toBe('success');
    expect(stationTone('maintenance')).toBe('warning');
    expect(stationTone('decommissioned')).toBe('danger');
    expect(stationTone('inactive')).toBe('neutral');
  });
});
