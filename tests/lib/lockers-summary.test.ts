import { describe, expect, it } from 'vitest';
import { buildLockerStats, type StatLocker } from '../../features/lockers/lib/locker-summary';

function mk(status: string, door: string | null = 'closed'): StatLocker {
  return { status, door_status: door };
}
function many(n: number, status: string, door: string | null = 'closed'): StatLocker[] {
  return Array.from({ length: n }, () => mk(status, door));
}

// 10 lockers: 4 available, 3 occupied (one with its door open), 1 reserved,
// 1 in maintenance (door open), 1 offline (door unknown).
const lockers: StatLocker[] = [
  ...many(4, 'available'),
  ...many(2, 'occupied'),
  mk('occupied', 'open'),
  mk('reserved'),
  mk('maintenance', 'open'),
  mk('offline', 'unknown'),
];

function byKey(list: StatLocker[]) {
  return Object.fromEntries(buildLockerStats(list).map((stat) => [stat.key, stat]));
}

describe('buildLockerStats', () => {
  it('returns the five cards in order', () => {
    expect(buildLockerStats(lockers).map((s) => s.key)).toEqual(['total', 'available', 'occupied', 'unavailable', 'doorOpen']);
  });

  it('counts the lockers and shows available and occupied as a share', () => {
    const stats = byKey(lockers);
    expect(stats['total']?.value).toBe('10');
    expect(stats['total']?.caption).toBe('At this station');
    expect(stats['available']?.value).toBe('4');
    expect(stats['available']?.caption).toBe('40% of lockers');
    expect(stats['available']?.tone).toBe('success');
    expect(stats['occupied']?.value).toBe('3');
    expect(stats['occupied']?.caption).toBe('30% of lockers');
  });

  it('turns available amber when nothing is free', () => {
    const full = byKey([...many(3, 'occupied')]);
    expect(full['available']?.value).toBe('0');
    expect(full['available']?.tone).toBe('warning');
  });

  it('adds maintenance and offline together and colours by how bad it is', () => {
    const stats = byKey(lockers);
    expect(stats['unavailable']?.value).toBe('2');
    expect(stats['unavailable']?.caption).toBe('1 maintenance, 1 offline');
    expect(stats['unavailable']?.tone).toBe('danger');
    expect(byKey([mk('maintenance'), mk('available')])['unavailable']?.tone).toBe('warning');
    const healthy = byKey(many(2, 'available'))['unavailable'];
    expect(healthy?.value).toBe('0');
    expect(healthy?.caption).toBe('All lockers in service');
    expect(healthy?.tone).toBe('success');
  });

  it('counts only doors reported as open', () => {
    const stats = byKey(lockers);
    expect(stats['doorOpen']?.value).toBe('2');
    expect(stats['doorOpen']?.caption).toBe('Check these lockers');
    expect(stats['doorOpen']?.tone).toBe('warning');
    const closed = byKey(many(2, 'available'))['doorOpen'];
    expect(closed?.value).toBe('0');
    expect(closed?.caption).toBe('All doors closed');
    expect(closed?.tone).toBe('success');
  });

  it('shows zeros instead of dividing by zero when the station has no lockers', () => {
    const empty = byKey([]);
    expect(empty['total']?.value).toBe('0');
    expect(empty['total']?.caption).toBe('No lockers at this station');
    expect(empty['available']?.caption).toBe('0% of lockers');
    expect(empty['available']?.tone).toBe('neutral');
    expect(empty['occupied']?.caption).toBe('0% of lockers');
  });
});
