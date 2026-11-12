import { describe, expect, it } from 'vitest';
import { stepIndex } from '../../features/stations/lib/photo-nav';

describe('stepIndex', () => {
  it('moves forward and back', () => {
    expect(stepIndex(0, 3, 1)).toBe(1);
    expect(stepIndex(2, 3, -1)).toBe(1);
  });
  it('wraps from the last photo to the first', () => {
    expect(stepIndex(2, 3, 1)).toBe(0);
  });
  it('wraps from the first photo to the last', () => {
    expect(stepIndex(0, 3, -1)).toBe(2);
  });
  it('stays on a single photo', () => {
    expect(stepIndex(0, 1, 1)).toBe(0);
    expect(stepIndex(0, 1, -1)).toBe(0);
  });
  it('returns 0 when there are no photos', () => {
    expect(stepIndex(0, 0, 1)).toBe(0);
  });
});
