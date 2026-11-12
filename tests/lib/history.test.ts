import { describe, it, expect } from 'vitest';
import { resolveCanGoBack } from '@/utils/history';

describe('resolveCanGoBack', () => {
  it('trusts the Navigation API when it says there is an earlier page', () => {
    expect(resolveCanGoBack(true, 1)).toBe(true);
  });

  it('trusts the Navigation API when it says there is none', () => {
    expect(resolveCanGoBack(false, 5)).toBe(false);
  });

  it('falls back to the history length when the Navigation API is missing', () => {
    expect(resolveCanGoBack(undefined, 1)).toBe(false);
    expect(resolveCanGoBack(undefined, 2)).toBe(true);
  });
});
