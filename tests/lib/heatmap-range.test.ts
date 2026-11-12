import { describe, expect, it } from 'vitest';
import {
  DEFAULT_HEATMAP_RANGE,
  canStepForward,
  currentMonthRange,
  heatmapRangeKey,
  heatmapWindow,
  istYearMonth,
  monthLabel,
  stepMonth,
  type HeatmapRange,
} from '@/features/users/lib/heatmap-range';

// 14 Oct 2026, 08:30 in India.
const NOW = new Date('2026-10-14T03:00:00Z');

describe('istYearMonth', () => {
  it('uses India time, so late evening UTC can already be the next month', () => {
    expect(istYearMonth(new Date('2026-09-30T18:00:00Z'))).toEqual({ year: 2026, month: 9 });
    expect(istYearMonth(new Date('2026-09-30T19:00:00Z'))).toEqual({ year: 2026, month: 10 });
  });
});

describe('heatmapWindow', () => {
  it('counts back from now for a days range', () => {
    const { from, to } = heatmapWindow({ kind: 'days', days: 7 }, NOW);
    expect(to.toISOString()).toBe('2026-10-14T03:00:00.000Z');
    expect(from.toISOString()).toBe('2026-10-07T03:00:00.000Z');
  });

  it('runs a month from midnight India time on the 1st to the 1st of the next month', () => {
    const { from, to } = heatmapWindow({ kind: 'month', year: 2026, month: 10 }, NOW);
    expect(from.toISOString()).toBe('2026-09-30T18:30:00.000Z');
    expect(to.toISOString()).toBe('2026-10-31T18:30:00.000Z');
  });

  it('rolls December into January of the next year', () => {
    const { from, to } = heatmapWindow({ kind: 'month', year: 2025, month: 12 }, NOW);
    expect(from.toISOString()).toBe('2025-11-30T18:30:00.000Z');
    expect(to.toISOString()).toBe('2025-12-31T18:30:00.000Z');
  });
});

describe('stepMonth', () => {
  it('starts from the current month when the range is a days range', () => {
    expect(stepMonth(DEFAULT_HEATMAP_RANGE, -1, NOW)).toEqual({ kind: 'month', year: 2026, month: 10 });
  });

  it('steps back across a year boundary', () => {
    expect(stepMonth({ kind: 'month', year: 2026, month: 1 }, -1, NOW)).toEqual({ kind: 'month', year: 2025, month: 12 });
  });

  it('steps forward up to the current month and no further', () => {
    const september: HeatmapRange = { kind: 'month', year: 2026, month: 9 };
    const october: HeatmapRange = { kind: 'month', year: 2026, month: 10 };
    expect(stepMonth(september, 1, NOW)).toEqual(october);
    expect(stepMonth(october, 1, NOW)).toEqual(october);
  });
});

describe('canStepForward', () => {
  it('is true only before the current month', () => {
    expect(canStepForward({ kind: 'month', year: 2026, month: 9 }, NOW)).toBe(true);
    expect(canStepForward({ kind: 'month', year: 2026, month: 10 }, NOW)).toBe(false);
    expect(canStepForward({ kind: 'days', days: 30 }, NOW)).toBe(false);
  });
});

describe('labels and keys', () => {
  it('names a month', () => {
    expect(monthLabel(2026, 10)).toBe('October 2026');
    expect(monthLabel(2026, 1)).toBe('January 2026');
  });

  it('gives each choice its own key', () => {
    expect(heatmapRangeKey({ kind: 'days', days: 30 })).toBe('days-30');
    expect(heatmapRangeKey(currentMonthRange(NOW))).toBe('month-2026-10');
  });
});
