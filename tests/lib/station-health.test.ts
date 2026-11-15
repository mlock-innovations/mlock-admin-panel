import { describe, expect, it } from 'vitest';
import {
  countHealth,
  describeHealthCounts,
  HEALTH_LABEL,
  stationHealth,
  type HealthInput,
} from '../../features/stations/lib/station-health';

const NOW = Date.parse('2026-10-18T13:00:00.000Z');

function station(overrides: Partial<HealthInput> = {}): HealthInput {
  return {
    status: 'active',
    last_heartbeat_at: '2026-10-18T12:58:00.000Z', // 2 minutes ago
    maintenance_lockers: 0,
    ...overrides,
  };
}

describe('stationHealth for an active station', () => {
  it('is healthy when it reported recently and no locker is in maintenance', () => {
    expect(stationHealth(station(), NOW)).toBe('healthy');
  });

  it('needs attention when it reported recently but a locker is in maintenance', () => {
    expect(stationHealth(station({ maintenance_lockers: 2 }), NOW)).toBe('attention');
  });

  it('turns from healthy to attention exactly at the 5 minute mark', () => {
    expect(stationHealth(station({ last_heartbeat_at: '2026-10-18T12:56:00.000Z' }), NOW)).toBe('healthy'); // 4 min
    expect(stationHealth(station({ last_heartbeat_at: '2026-10-18T12:55:00.000Z' }), NOW)).toBe('attention'); // 5 min
  });

  it('needs attention when the last heartbeat is stale but under an hour', () => {
    expect(stationHealth(station({ last_heartbeat_at: '2026-10-18T12:40:00.000Z' }), NOW)).toBe('attention');
  });

  it('is not reporting after an hour, after days, or when it never reported', () => {
    expect(stationHealth(station({ last_heartbeat_at: '2026-10-18T10:00:00.000Z' }), NOW)).toBe('critical');
    expect(stationHealth(station({ last_heartbeat_at: '2026-10-15T13:00:00.000Z' }), NOW)).toBe('critical');
    expect(stationHealth(station({ last_heartbeat_at: null }), NOW)).toBe('critical');
  });

  it('needs attention when the heartbeat time cannot be read', () => {
    expect(stationHealth(station({ last_heartbeat_at: 'not a date' }), NOW)).toBe('attention');
  });

  it('ignores capital letters and spaces in the status', () => {
    expect(stationHealth(station({ status: ' Active ' }), NOW)).toBe('healthy');
  });
});

describe('stationHealth for stations not expected to report', () => {
  it('always needs attention while a station is in maintenance', () => {
    expect(stationHealth(station({ status: 'maintenance' }), NOW)).toBe('attention');
    expect(stationHealth(station({ status: 'maintenance', last_heartbeat_at: null }), NOW)).toBe('attention');
  });

  it('is idle when a station is inactive, whether or not it ever reported', () => {
    expect(stationHealth(station({ status: 'inactive' }), NOW)).toBe('idle');
    expect(stationHealth(station({ status: 'inactive', last_heartbeat_at: null }), NOW)).toBe('idle');
  });

  it('is idle for a status it does not know', () => {
    expect(stationHealth(station({ status: 'archived' }), NOW)).toBe('idle');
  });
});

describe('countHealth', () => {
  it('counts each state and the total', () => {
    const counts = countHealth(
      [
        station(),
        station(),
        station({ maintenance_lockers: 1 }),
        station({ last_heartbeat_at: null }),
        station({ status: 'inactive' }),
      ],
      NOW,
    );
    expect(counts).toEqual({ healthy: 2, attention: 1, critical: 1, idle: 1, total: 5 });
  });

  it('is all zeros for no stations', () => {
    expect(countHealth([], NOW)).toEqual({ healthy: 0, attention: 0, critical: 0, idle: 0, total: 0 });
  });
});

describe('describeHealthCounts', () => {
  it('lists only the states that exist, in a fixed order', () => {
    expect(describeHealthCounts({ healthy: 28, attention: 2, critical: 5, idle: 0, total: 35 })).toBe(
      '28 healthy, 2 to check, 5 not reporting',
    );
    expect(describeHealthCounts({ healthy: 1, attention: 0, critical: 0, idle: 3, total: 4 })).toBe('1 healthy, 3 inactive');
  });

  it('reads the same for one station to check as for many', () => {
    expect(describeHealthCounts({ healthy: 0, attention: 1, critical: 0, idle: 0, total: 1 })).toBe('1 to check');
  });

  it('says so when there are no stations', () => {
    expect(describeHealthCounts({ healthy: 0, attention: 0, critical: 0, idle: 0, total: 0 })).toBe('No stations yet');
  });
});

describe('HEALTH_LABEL', () => {
  it('uses wording that does not clash with "Needs attention" on the Stations page', () => {
    expect(HEALTH_LABEL).toEqual({
      healthy: 'Healthy',
      attention: 'Check soon',
      critical: 'Not reporting',
      idle: 'Inactive',
    });
  });
});
