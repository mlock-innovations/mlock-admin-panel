import { describe, expect, it } from 'vitest';
import { formatRupeesCompact, sparklinePath } from '@/features/revenue/lib/report-format';

describe('formatRupeesCompact', () => {
  it.each([
    [0, '₹0'],
    [99900, '₹999'],
    [100000, '₹1K'],
    [150000, '₹1.5K'],
    [10000000, '₹1L'],
    [25000000, '₹2.5L'],
    [1000000000, '₹1Cr'],
    [-150000, '-₹1.5K'],
  ] as const)('%d paise reads %s', (paise, text) => {
    expect(formatRupeesCompact(paise)).toBe(text);
  });
});

describe('sparklinePath', () => {
  it('draws the lowest value at the bottom and the highest at the top', () => {
    expect(sparklinePath([0, 10, 5], 100, 20)).toBe('M0,20 L50,0 L100,10');
  });

  it('draws a flat line in the middle when nothing changes, and for a single value', () => {
    expect(sparklinePath([5, 5], 100, 20)).toBe('M0,10 L100,10');
    expect(sparklinePath([7], 100, 20)).toBe('M0,10 L100,10');
  });

  it('draws nothing for no values', () => {
    expect(sparklinePath([], 100, 20)).toBe('');
  });
});
