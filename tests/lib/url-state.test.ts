import { describe, it, expect } from 'vitest';
import { readChoice, withParams } from '@/utils/url-state';

describe('withParams', () => {
  it('adds a parameter and keeps the others', () => {
    expect(withParams('/bookings', 'status=active', { open: 'b1' })).toBe('/bookings?status=active&open=b1');
  });

  it('replaces a parameter that is already there', () => {
    expect(withParams('/bookings', 'open=1', { open: '2' })).toBe('/bookings?open=2');
  });

  it('removes a parameter when the value is null and keeps the others', () => {
    expect(withParams('/bookings', 'status=active&open=b1', { open: null })).toBe('/bookings?status=active');
  });

  it('returns the bare path when no parameters are left', () => {
    expect(withParams('/bookings', 'open=b1', { open: null })).toBe('/bookings');
  });

  it('applies several updates at once', () => {
    expect(withParams('/bookings', 'open=b1&tab=timeline', { tab: 'actions', open: null })).toBe('/bookings?tab=actions');
  });
});

describe('readChoice', () => {
  const tabs = ['timeline', 'activity', 'actions'] as const;

  it('returns the value when it is allowed', () => {
    expect(readChoice('activity', tabs, 'timeline')).toBe('activity');
  });

  it('returns the fallback when the value is missing', () => {
    expect(readChoice(null, tabs, 'timeline')).toBe('timeline');
  });

  it('returns the fallback when the value is not a known choice', () => {
    expect(readChoice('nonsense', tabs, 'timeline')).toBe('timeline');
  });
});
