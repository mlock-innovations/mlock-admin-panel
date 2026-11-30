import { describe, expect, it } from 'vitest';
import { istDateString } from '@/features/users/lib/booking-calendar';

describe('istDateString', () => {
  it('gives the date in India, which is ahead of UTC', () => {
    expect(istDateString(new Date('2026-09-30T18:00:00Z'))).toBe('2026-09-30');
    expect(istDateString(new Date('2026-09-30T18:30:00Z'))).toBe('2026-10-01');
    expect(istDateString(new Date('2026-10-14T03:00:00Z'))).toBe('2026-10-14');
  });
});
