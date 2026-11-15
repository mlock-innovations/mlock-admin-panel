import { describe, it, expect } from 'vitest';
import { occupancyTone, stationStatusVariant, stationSubtitle } from '@/features/stations/lib/station-display';

describe('stationStatusVariant', () => {
  it('maps station statuses to badge variants', () => {
    expect(stationStatusVariant('active')).toBe('active');
    expect(stationStatusVariant('maintenance')).toBe('warning');
    expect(stationStatusVariant('inactive')).toBe('inactive');
    expect(stationStatusVariant('decommissioned')).toBe('inactive');
  });
});

describe('occupancyTone', () => {
  it('is green up to 50, amber above 50, red above 80', () => {
    expect(occupancyTone(0)).toBe('success');
    expect(occupancyTone(50)).toBe('success');
    expect(occupancyTone(51)).toBe('warning');
    expect(occupancyTone(80)).toBe('warning');
    expect(occupancyTone(81)).toBe('danger');
  });
});

describe('stationSubtitle', () => {
  it('joins area and city', () => {
    expect(stationSubtitle({ area: 'Vijay Nagar', city: 'Indore' })).toBe('Vijay Nagar, Indore');
  });
  it('skips a missing area', () => {
    expect(stationSubtitle({ area: null, city: 'Indore' })).toBe('Indore');
  });
  it('is empty when both are missing', () => {
    expect(stationSubtitle({ area: null, city: '' })).toBe('');
  });
});
