import { describe, expect, it } from 'vitest';
import { SELF_TIMED_SCREENS, formatDuration, timelineRows } from '@/features/kiosk/lib/kiosk-timeline';

// What the Kiosk page tells an admin about when the idle screen starts. Each group of screens has its own wait:
// Home, the mobile number and PIN screens (with the notices that have no booking behind them), and the Help screen.

describe('formatDuration', () => {
  it('shows short times in seconds', () => {
    expect(formatDuration(10)).toBe('10 seconds');
    expect(formatDuration(45)).toBe('45 seconds');
  });

  it('shows whole minutes as minutes', () => {
    expect(formatDuration(60)).toBe('1 minute');
    expect(formatDuration(120)).toBe('2 minutes');
    expect(formatDuration(600)).toBe('10 minutes');
  });

  it('shows minutes and seconds together', () => {
    expect(formatDuration(90)).toBe('1 min 30 s');
    expect(formatDuration(150)).toBe('2 min 30 s');
  });

  it('says 1 second, not 1 seconds', () => {
    expect(formatDuration(1)).toBe('1 second');
  });
});

describe('timelineRows', () => {
  const times = { homeSeconds: 30, quietSeconds: 60, helpSeconds: 90 };

  it('has a Home row, a row for the mobile number and PIN screens and a Help row, in that order', () => {
    expect(timelineRows(times).map((row) => row.id)).toEqual(['home', 'quiet', 'help']);
  });

  it('gives each row its own wait in seconds', () => {
    expect(timelineRows(times).map((row) => row.seconds)).toEqual([30, 60, 90]);
    expect(timelineRows({ homeSeconds: 45, quietSeconds: 15, helpSeconds: 600 }).map((row) => row.seconds)).toEqual([45, 15, 600]);
  });

  it('draws the longest row full width and the others in proportion', () => {
    expect(timelineRows(times).map((row) => row.widthPercent)).toEqual([(30 / 90) * 100, (60 / 90) * 100, 100]);
    expect(timelineRows({ homeSeconds: 30, quietSeconds: 60, helpSeconds: 60 }).map((row) => row.widthPercent)).toEqual([50, 100, 100]);
  });

  it('draws a row full width when it is the longest, whichever row that is', () => {
    expect(timelineRows({ homeSeconds: 300, quietSeconds: 60, helpSeconds: 60 })[0]?.widthPercent).toBe(100);
  });

  it('gives every row a plain, different label', () => {
    const labels = timelineRows(times).map((row) => row.label);
    for (const label of labels) expect(label.trim()).not.toBe('');
    expect(new Set(labels).size).toBe(labels.length);
  });
});

describe('screens that run their own countdown', () => {
  it('lists them, without repeats', () => {
    expect(SELF_TIMED_SCREENS.length).toBeGreaterThan(0);
    expect(new Set(SELF_TIMED_SCREENS).size).toBe(SELF_TIMED_SCREENS.length);
  });
});
