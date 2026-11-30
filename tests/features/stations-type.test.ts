import { describe, it, expect } from 'vitest';
import { stationTypeLabel } from '@/features/stations/lib/station-display';

describe('stationTypeLabel', () => {
  it('says Indoor for true', () => {
    expect(stationTypeLabel({ is_indoor: true })).toBe('Indoor');
  });
  it('says Outdoor only for an explicit false', () => {
    expect(stationTypeLabel({ is_indoor: false })).toBe('Outdoor');
  });
  it('says nothing when the value is missing', () => {
    expect(stationTypeLabel({})).toBeNull();
    expect(stationTypeLabel({ is_indoor: null })).toBeNull();
  });
});
