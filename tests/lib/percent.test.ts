import { describe, it, expect } from 'vitest';
import { clampPercent, percentOf } from '@/lib/percent';

describe('percentOf', () => {
  it('returns the rounded percentage', () => {
    expect(percentOf(5, 28)).toBe(18);
    expect(percentOf(1, 2)).toBe(50);
  });
  it('rounds thirds', () => {
    expect(percentOf(1, 3)).toBe(33);
    expect(percentOf(2, 3)).toBe(67);
  });
  it('is zero when the total is zero or negative', () => {
    expect(percentOf(3, 0)).toBe(0);
    expect(percentOf(3, -4)).toBe(0);
  });
  it('caps at 100 when the part exceeds the total', () => {
    expect(percentOf(9, 3)).toBe(100);
  });
  it('is zero for a negative part', () => {
    expect(percentOf(-2, 10)).toBe(0);
  });
  it('is zero for NaN or Infinity', () => {
    expect(percentOf(Number.NaN, 10)).toBe(0);
    expect(percentOf(1, Number.POSITIVE_INFINITY)).toBe(0);
  });
});

describe('clampPercent', () => {
  it('limits values to the range 0 to 100', () => {
    expect(clampPercent(150)).toBe(100);
    expect(clampPercent(-5)).toBe(0);
    expect(clampPercent(42)).toBe(42);
  });
  it('turns NaN into 0', () => {
    expect(clampPercent(Number.NaN)).toBe(0);
  });
});
