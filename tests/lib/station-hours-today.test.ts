import { describe, expect, it } from 'vitest';
import { dayKeyFor } from '../../features/stations/lib/station-hours';

describe('dayKeyFor', () => {
  it('names the weekday of a date', () => {
    expect(dayKeyFor(new Date(2026, 9, 13))).toBe('tuesday');
    expect(dayKeyFor(new Date(2026, 9, 17))).toBe('saturday');
  });
  it('treats Sunday as the start of the week', () => {
    expect(dayKeyFor(new Date(2026, 9, 18))).toBe('sunday');
    expect(dayKeyFor(new Date(2026, 9, 19))).toBe('monday');
  });
});
