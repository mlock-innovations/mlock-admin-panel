import { describe, expect, it } from 'vitest';
import { coordinateText, formFromStation, parseCoordinates } from '../../features/stations/lib/station-edit';
import type { Station } from '../../features/stations/types/station.types';

const STATION: Station = {
  id: 's1',
  name: 'STIND-01',
  city: 'Indore',
  state: 'Madhya Pradesh',
  status: 'active',
  address_line1: '275',
  address_line2: null,
  pincode: '455001',
  area: null,
  landmark: 'Infront of Mandir',
  contact_phone: null,
  wifi_ssid: 'Homelab',
  wifi_password: null,
  is_indoor: true,
  mqtt_client_id: null,
  total_lockers: 6,
  available_lockers: 2,
  occupied_lockers: 0,
  maintenance_lockers: 3,
  last_heartbeat_at: null,
  created_at: '2026-09-30T13:12:00.000Z',
};

describe('formFromStation', () => {
  it('copies the editable fields', () => {
    const form = formFromStation(STATION);
    expect(form).toMatchObject({ name: 'STIND-01', city: 'Indore', pincode: '455001', landmark: 'Infront of Mandir', wifi_ssid: 'Homelab', is_indoor: true });
  });
  it('turns missing values into empty strings', () => {
    const form = formFromStation(STATION);
    expect(form).toMatchObject({ address_line2: '', area: '', contact_phone: '', wifi_password: '' });
  });
});

describe('coordinateText', () => {
  it('shows the number, or nothing when unknown', () => {
    expect(coordinateText(22.979839)).toBe('22.979839');
    expect(coordinateText(undefined)).toBe('');
  });
});

describe('parseCoordinates', () => {
  it('accepts valid coordinates', () => {
    expect(parseCoordinates('22.979839', '76.056346')).toEqual({ latitude: 22.979839, longitude: 76.056346 });
  });
  it('accepts the limits', () => {
    expect(parseCoordinates('-90', '-180')).toEqual({ latitude: -90, longitude: -180 });
    expect(parseCoordinates('90', '180')).toEqual({ latitude: 90, longitude: 180 });
  });
  it('rejects a missing or out-of-range latitude', () => {
    for (const bad of ['', '  ', 'abc', '91', '-90.5', '22.9abc']) {
      expect(parseCoordinates(bad, '76')).toEqual({ error: 'Latitude must be a number between -90 and 90.' });
    }
  });
  it('rejects a missing or out-of-range longitude', () => {
    for (const bad of ['', 'x', '181', '-181']) {
      expect(parseCoordinates('22', bad)).toEqual({ error: 'Longitude must be a number between -180 and 180.' });
    }
  });
});
