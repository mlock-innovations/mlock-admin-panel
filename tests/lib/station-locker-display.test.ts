import { describe, expect, it } from 'vitest';
import { lockerColor, lockerPositionLabel, lockerSizeLabel } from '../../features/stations/lib/locker-display';

describe('lockerColor', () => {
  it('gives each known status its theme colour', () => {
    expect(lockerColor('available')).toBe('var(--c-success)');
    expect(lockerColor('occupied')).toBe('var(--c-accent)');
    expect(lockerColor('maintenance')).toBe('var(--c-warning)');
    expect(lockerColor('reserved')).toBe('var(--c-purple)');
  });

  it('ignores capital letters and surrounding spaces', () => {
    expect(lockerColor('  Available ')).toBe('var(--c-success)');
    expect(lockerColor('OCCUPIED')).toBe('var(--c-accent)');
  });

  it('treats an unknown status like maintenance', () => {
    expect(lockerColor('offline')).toBe(lockerColor('maintenance'));
    expect(lockerColor('')).toBe('var(--c-warning)');
  });
});

describe('lockerSizeLabel', () => {
  it('capitalises the size and shows a dash when there is none', () => {
    expect(lockerSizeLabel('small')).toBe('Small');
    expect(lockerSizeLabel('phone')).toBe('Phone');
    expect(lockerSizeLabel(null)).toBe('\u2014');
    expect(lockerSizeLabel('')).toBe('\u2014');
  });
});

describe('lockerPositionLabel', () => {
  it('writes the row and column, or returns null when either is missing', () => {
    expect(lockerPositionLabel(2, 3)).toBe('Row 2, Col 3');
    expect(lockerPositionLabel(null, 3)).toBeNull();
    expect(lockerPositionLabel(2, null)).toBeNull();
    expect(lockerPositionLabel(null, null)).toBeNull();
  });
});
