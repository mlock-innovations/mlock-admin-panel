import { describe, expect, it } from 'vitest';
import { summarizeLockers } from '../../features/stations/lib/locker-summary';
import { occupancyTone } from '../../features/stations/lib/station-display';

function counts(total: number, available: number, occupied: number, maintenance: number) {
  return { total_lockers: total, available_lockers: available, occupied_lockers: occupied, maintenance_lockers: maintenance };
}

describe('summarizeLockers', () => {
  it('passes the counts through and works out the occupied percentage', () => {
    const summary = summarizeLockers(counts(10, 4, 5, 1));
    expect(summary.total).toBe(10);
    expect(summary.available).toBe(4);
    expect(summary.occupied).toBe(5);
    expect(summary.maintenance).toBe(1);
    expect(summary.percent).toBe(50);
    expect(summary.tone).toBe(occupancyTone(50));
  });

  it('rounds the percentage to a whole number', () => {
    expect(summarizeLockers(counts(3, 2, 1, 0)).percent).toBe(33);
    expect(summarizeLockers(counts(3, 1, 2, 0)).percent).toBe(67);
  });

  it('shows 0 percent instead of dividing by zero when the station has no lockers', () => {
    const summary = summarizeLockers(counts(0, 0, 0, 0));
    expect(summary.percent).toBe(0);
    expect(summary.tone).toBe(occupancyTone(0));
  });

  it('keeps the percentage between 0 and 100 even if the counts are inconsistent', () => {
    expect(summarizeLockers(counts(10, 0, 12, 0)).percent).toBe(100);
    expect(summarizeLockers(counts(10, 0, -3, 0)).percent).toBe(0);
  });
});
