import { describe, expect, it } from 'vitest';
import { COLORS } from '@/utils/constants';
import { SERIES_COLORS, methodColor, seriesColor, sizeColor } from '@/features/revenue/lib/viz';

describe('chart colours', () => {
  it('has six distinct slots, in a fixed order', () => {
    expect(SERIES_COLORS).toHaveLength(6);
    expect(new Set(SERIES_COLORS).size).toBe(6);
    expect(SERIES_COLORS[0]).toBe(COLORS.viz1);
    expect(SERIES_COLORS[5]).toBe(COLORS.viz6);
  });

  it('never repeats a colour: the seventh series and beyond are grey', () => {
    expect(seriesColor(0)).toBe(COLORS.viz1);
    expect(seriesColor(5)).toBe(COLORS.viz6);
    expect(seriesColor(6)).toBe(COLORS.textFaint);
    expect(seriesColor(20)).toBe(COLORS.textFaint);
  });

  it('keeps one colour per locker size and per payment method', () => {
    expect(sizeColor('small')).toBe(COLORS.viz1);
    expect(sizeColor('medium')).toBe(COLORS.viz2);
    expect(sizeColor('large')).toBe(COLORS.viz3);
    expect(sizeColor('phone')).toBe(COLORS.viz4);
    expect(sizeColor('mystery')).toBe(COLORS.textFaint);
    expect(methodColor('upi')).toBe(COLORS.viz1);
    expect(methodColor('card')).toBe(COLORS.viz2);
    expect(methodColor('netbanking')).toBe(COLORS.viz3);
    expect(methodColor('wallet')).toBe(COLORS.viz4);
    expect(methodColor('unknown')).toBe(COLORS.textFaint);
  });
});
