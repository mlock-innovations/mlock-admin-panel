import { describe, expect, it } from 'vitest';
import { comparisonRows } from '@/features/pricing/lib/price-compare';

describe('comparisonRows', () => {
  it('prices each standard booking length for every size, leaving out lengths a size does not allow', () => {
    const values = {
      small: { pricePerHourPaise: 4000, minDurationMinutes: 30, maxDurationMinutes: 1440 },
      medium: { pricePerHourPaise: 6000, minDurationMinutes: 60, maxDurationMinutes: 720 },
    };
    const rows = comparisonRows(values, ['small', 'medium', 'large']);
    expect(rows.map((row) => row.minutes)).toEqual([30, 60, 120, 240, 1440]);
    expect(rows.map((row) => row.paise['small'])).toEqual([2000, 4000, 8000, 16000, 96000]);
    expect(rows.map((row) => row.paise['medium'])).toEqual([null, 6000, 12000, 24000, null]);
    expect(rows.map((row) => row.paise['large'])).toEqual([null, null, null, null, null]);
  });

  it('leaves a size blank while its form is not valid', () => {
    const rows = comparisonRows({ small: null }, ['small']);
    expect(rows.map((row) => row.paise['small'])).toEqual([null, null, null, null, null]);
  });

  it('rounds to a whole paisa the same way the server does', () => {
    const rows = comparisonRows({ small: { pricePerHourPaise: 103, minDurationMinutes: 30, maxDurationMinutes: 1440 } }, ['small']);
    expect(rows[0]?.paise['small']).toBe(52);
    expect(rows[1]?.paise['small']).toBe(103);
  });
});
