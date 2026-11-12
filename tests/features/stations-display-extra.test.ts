import { describe, it, expect } from 'vitest';
import { formatAddedDate, stationAddressNote } from '@/features/stations/lib/station-display';

describe('stationAddressNote', () => {
  it('joins the landmark and the pincode', () => {
    expect(stationAddressNote({ landmark: 'Near the mall', pincode: '452001' })).toBe('Near the mall · 452001');
  });
  it('shows only the pincode when there is no landmark', () => {
    expect(stationAddressNote({ landmark: null, pincode: '452001' })).toBe('452001');
  });
  it('is empty when both are missing', () => {
    expect(stationAddressNote({ landmark: '', pincode: '' })).toBe('');
  });
});

describe('formatAddedDate', () => {
  it('formats a date as day, short month and year', () => {
    expect(formatAddedDate('2026-03-15T12:00:00Z', 'UTC')).toMatch(/^15 Mar,? 2026$/);
  });
  it('shows a dash for a date that cannot be read', () => {
    expect(formatAddedDate('not-a-date')).toBe('—');
  });
  it('shows a dash for an empty string', () => {
    expect(formatAddedDate('')).toBe('—');
  });
});
