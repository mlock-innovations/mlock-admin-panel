import { describe, expect, it } from 'vitest';
import { pinClassName } from '../../features/stations/lib/map-pin-style';

describe('pinClassName', () => {
  it('maps known statuses', () => {
    expect(pinClassName('active', false)).toBe('mlock-pin mlock-pin--active');
    expect(pinClassName('maintenance', false)).toBe('mlock-pin mlock-pin--maintenance');
    expect(pinClassName('inactive', false)).toBe('mlock-pin mlock-pin--inactive');
  });
  it('ignores case and spaces', () => {
    expect(pinClassName(' Active ', false)).toBe('mlock-pin mlock-pin--active');
  });
  it('falls back to a neutral class for unknown statuses', () => {
    expect(pinClassName('something-new', false)).toBe('mlock-pin mlock-pin--other');
  });
  it('marks the selected pin', () => {
    expect(pinClassName('active', true)).toBe('mlock-pin mlock-pin--active mlock-pin--selected');
  });
});
