import { describe, expect, it } from 'vitest';
import { sortLockersByPosition } from '@/features/lockers/lib/locker-display';

function locker(locker_number: string, row_position: number | null, column_position: number | null) {
  return { locker_number, row_position, column_position };
}

function numbers(lockers: ReadonlyArray<{ locker_number: string }>): string[] {
  return lockers.map((item) => item.locker_number);
}

describe('sortLockersByPosition', () => {
  it('orders by row, then by column', () => {
    const sorted = sortLockersByPosition([locker('C', 2, 1), locker('B', 1, 3), locker('A', 1, 1), locker('D', 2, 2)]);
    expect(numbers(sorted)).toEqual(['A', 'B', 'C', 'D']);
  });

  it('puts lockers without a full position last', () => {
    const sorted = sortLockersByPosition([locker('NONE', null, null), locker('HALF', 1, null), locker('A', 3, 3)]);
    expect(numbers(sorted)).toEqual(['A', 'HALF', 'NONE']);
  });

  it('breaks ties by locker number, comparing numbers as numbers', () => {
    const sorted = sortLockersByPosition([locker('L10', 1, 1), locker('L2', 1, 1)]);
    expect(numbers(sorted)).toEqual(['L2', 'L10']);
  });

  it('does not change the original array', () => {
    const original = [locker('B', 2, 1), locker('A', 1, 1)];
    const sorted = sortLockersByPosition(original);
    expect(numbers(original)).toEqual(['B', 'A']);
    expect(sorted).not.toBe(original);
  });

  it('returns an empty array for no lockers', () => {
    expect(sortLockersByPosition([])).toEqual([]);
  });
});
