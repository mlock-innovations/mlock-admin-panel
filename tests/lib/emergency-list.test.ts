import { describe, expect, it } from 'vitest';
import {
  apiErrorMessage,
  countStations,
  filterStations,
  holdProgress,
  reasonProblem,
  secondsLeft,
  statusLabel,
} from '@/features/emergency/lib/emergency-list';
import type { EmergencyStationStatus } from '@/features/emergency/types/emergency.types';

function station(id: string, name: string, city: string, emergency: boolean): EmergencyStationStatus {
  return {
    station_id: id,
    station_name: name,
    station_city: city,
    current_status: emergency ? 'maintenance' : 'active',
    is_emergency: emergency,
    emergency_data: emergency
      ? { previous_status: 'active', triggered_at: '2026-10-25T10:00:00.000Z', triggered_by_admin_id: 'a1', triggered_by_name: 'Saif', reason: 'Fire alarm' }
      : null,
  };
}

const A = station('1', 'Alpha Mall', 'Indore', false);
const B = station('2', 'Beta Park', 'Bhopal', true);
const C = station('3', 'Citi Centre', 'Indore', false);

describe('reasonProblem', () => {
  it('asks for 3 to 500 characters after trimming', () => {
    expect(reasonProblem('')).not.toBeNull();
    expect(reasonProblem('   ')).not.toBeNull();
    expect(reasonProblem(' ab ')).not.toBeNull();
    expect(reasonProblem('abc')).toBeNull();
    expect(reasonProblem('  abc  ')).toBeNull();
    expect(reasonProblem('x'.repeat(500))).toBeNull();
    expect(reasonProblem('x'.repeat(501))).not.toBeNull();
  });
});

describe('countStations', () => {
  it('splits stations into in emergency and normal', () => {
    expect(countStations([A, B, C])).toEqual({ total: 3, inEmergency: 1, normal: 2 });
    expect(countStations([])).toEqual({ total: 0, inEmergency: 0, normal: 0 });
  });
});

describe('filterStations', () => {
  it('lists stations in emergency first, then by name', () => {
    expect(filterStations([C, A, B], '', '').map((s) => s.station_id)).toEqual(['2', '1', '3']);
  });
  it('filters by emergency state', () => {
    expect(filterStations([A, B, C], 'emergency', '').map((s) => s.station_id)).toEqual(['2']);
    expect(filterStations([A, B, C], 'normal', '').map((s) => s.station_id)).toEqual(['1', '3']);
  });
  it('searches name and city, ignoring case and spaces around the text', () => {
    expect(filterStations([A, B, C], '', '  INDORE ').map((s) => s.station_id)).toEqual(['1', '3']);
    expect(filterStations([A, B, C], '', 'beta').map((s) => s.station_id)).toEqual(['2']);
    expect(filterStations([A, B, C], '', 'nothing')).toEqual([]);
  });
  it('combines the filter and the search', () => {
    expect(filterStations([A, B, C], 'normal', 'citi').map((s) => s.station_id)).toEqual(['3']);
  });
});

describe('holdProgress and secondsLeft', () => {
  it('goes from 0 to 100 over the hold time and stays inside that range', () => {
    expect(holdProgress(0, 3)).toBe(0);
    expect(holdProgress(1500, 3)).toBe(50);
    expect(holdProgress(3000, 3)).toBe(100);
    expect(holdProgress(9000, 3)).toBe(100);
    expect(holdProgress(-50, 3)).toBe(0);
  });
  it('counts whole seconds left, rounding up', () => {
    expect(secondsLeft(0, 3)).toBe(3);
    expect(secondsLeft(50, 3)).toBe(2);
    expect(secondsLeft(99.9, 3)).toBe(1);
    expect(secondsLeft(100, 3)).toBe(0);
  });
});

describe('apiErrorMessage', () => {
  it('reads a plain string error', () => {
    expect(apiErrorMessage({ error: 'Nope' }, 400)).toBe('Nope');
  });
  it('reads the backend shape { error: { code, message } }', () => {
    expect(apiErrorMessage({ success: false, error: { code: 'ALREADY_EMERGENCY', message: 'Station is already in emergency offline mode' } }, 409)).toBe(
      'Station is already in emergency offline mode',
    );
  });
  it('reads a top-level message', () => {
    expect(apiErrorMessage({ message: 'Bad thing' }, 500)).toBe('Bad thing');
  });
  it('falls back to the status when there is nothing readable', () => {
    expect(apiErrorMessage(null, 502)).toBe('Request failed (502)');
    expect(apiErrorMessage({ error: {} }, 500)).toBe('Request failed (500)');
    expect(apiErrorMessage({ error: '  ' }, 500)).toBe('Request failed (500)');
  });
});

describe('statusLabel', () => {
  it('makes a status readable', () => {
    expect(statusLabel('maintenance')).toBe('Maintenance');
    expect(statusLabel('in_use')).toBe('In use');
    expect(statusLabel('')).toBe('Unknown');
  });
});
