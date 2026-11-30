import { describe, expect, it } from 'vitest';
import { isDemoRecord } from '@/lib/demo';

describe('isDemoRecord', () => {
  it('is true for a record the server flagged as demo', () => {
    expect(isDemoRecord({ is_demo: true })).toBe(true);
  });

  it('is false for a record the server flagged as real', () => {
    expect(isDemoRecord({ is_demo: false })).toBe(false);
  });

  it('is false when the server sent no flag', () => {
    expect(isDemoRecord({})).toBe(false);
  });

  it('is false when the flag is null', () => {
    expect(isDemoRecord({ is_demo: null })).toBe(false);
  });
});
