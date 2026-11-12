import { describe, expect, it } from 'vitest';
import {
  addDays,
  applyPreset,
  buildReportQuery,
  dayCount,
  effectiveInterval,
  initialFilters,
  presetRange,
  todayInIndia,
  validateFilters,
  type ReportFilters,
} from '@/features/revenue/lib/report-query';
import { REPORT_SECTIONS, isReportSection } from '@/features/revenue/lib/report-sections';

const NOW = new Date('2026-03-10T20:00:00Z'); // 11 March, 01:30 in India

function filters(change: Partial<ReportFilters> = {}): ReportFilters {
  return { preset: 'custom', from: '2026-03-01', to: '2026-03-02', stationId: '', lockerSize: '', hourFrom: '', hourTo: '', interval: 'auto', ...change };
}

describe('dates in India', () => {
  it('adds days across month ends', () => {
    expect(addDays('2026-02-27', 3)).toBe('2026-03-02');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('counts both ends of a range', () => {
    expect(dayCount('2026-03-01', '2026-03-01')).toBe(1);
    expect(dayCount('2026-03-01', '2026-03-07')).toBe(7);
  });

  it('knows which day it is in India, not in UTC', () => {
    expect(todayInIndia(new Date('2026-03-10T20:00:00Z'))).toBe('2026-03-11');
    expect(todayInIndia(new Date('2026-03-10T17:00:00Z'))).toBe('2026-03-10');
  });
});

describe('presets', () => {
  it.each([
    ['today', '2026-03-11', '2026-03-11'],
    ['7d', '2026-03-05', '2026-03-11'],
    ['30d', '2026-02-10', '2026-03-11'],
    ['90d', '2025-12-12', '2026-03-11'],
    ['mtd', '2026-03-01', '2026-03-11'],
  ] as const)('%s runs from %s to %s', (preset, from, to) => {
    expect(presetRange(preset, NOW)).toEqual({ from, to });
  });

  it('starts on the last 30 days with nothing narrowed', () => {
    expect(initialFilters(NOW)).toEqual({ preset: '30d', from: '2026-02-10', to: '2026-03-11', stationId: '', lockerSize: '', hourFrom: '', hourTo: '', interval: 'auto' });
  });

  it('applying a preset moves the dates and keeps the other filters; custom keeps the dates', () => {
    const base = filters({ stationId: 'abc', hourFrom: '7', hourTo: '17' });
    expect(applyPreset(base, '7d', NOW)).toMatchObject({ preset: '7d', from: '2026-03-05', to: '2026-03-11', stationId: 'abc', hourFrom: '7', hourTo: '17' });
    expect(applyPreset(base, 'custom', NOW)).toMatchObject({ preset: 'custom', from: '2026-03-01', to: '2026-03-02' });
  });
});

describe('effectiveInterval', () => {
  it('picks a readable size for the length of the range when set to auto', () => {
    expect(effectiveInterval(filters({ from: '2026-03-01', to: '2026-03-01' }))).toBe('hour');
    expect(effectiveInterval(filters({ from: '2026-03-01', to: '2026-03-02' }))).toBe('hour');
    expect(effectiveInterval(filters({ from: '2026-03-01', to: '2026-03-31' }))).toBe('day');
    expect(effectiveInterval(filters({ from: '2025-09-01', to: '2026-03-31' }))).toBe('week');
    expect(effectiveInterval(filters({ from: '2024-09-01', to: '2026-03-31' }))).toBe('month');
  });

  it('keeps a size the admin chose', () => {
    expect(effectiveInterval(filters({ interval: 'week' }))).toBe('week');
  });
});

describe('validateFilters', () => {
  it('accepts good filters', () => {
    expect(validateFilters(filters())).toBeNull();
    expect(validateFilters(filters({ hourFrom: '7', hourTo: '17' }))).toBeNull();
    expect(validateFilters(filters({ hourFrom: '0', hourTo: '24' }))).toBeNull();
    expect(validateFilters(filters({ from: '2026-03-01', to: '2026-03-01', interval: 'minute' }))).toBeNull();
  });

  it.each([
    ['a missing date', { from: '' }, 'Pick a start and an end date'],
    ['an end before the start', { from: '2026-03-05', to: '2026-03-01' }, 'The end date is before the start date'],
    ['a range over 800 days', { from: '2022-01-01', to: '2026-03-01' }, 'Pick a range of 800 days or less'],
    ['one hour only', { hourFrom: '7' }, 'Set both hours, or clear both'],
    ['an hour that is not whole', { hourFrom: '7.5', hourTo: '17' }, 'Hours must be whole numbers from 0 to 24'],
    ['an hour above 24', { hourFrom: '7', hourTo: '25' }, 'Hours must be whole numbers from 0 to 24'],
    ['hours in the wrong order', { hourFrom: '17', hourTo: '7' }, 'The first hour must be before the second'],
    ['a minute view over two days', { interval: 'minute' }, 'The minute interval is too fine for that range. Pick a larger one.'],
    ['an hourly view over 90 days', { from: '2026-01-01', to: '2026-03-31', interval: 'hour' }, 'The hour interval is too fine for that range. Pick a larger one.'],
  ] as const)('refuses %s', (_name, change, message) => {
    expect(validateFilters(filters(change))).toBe(message);
  });
});

describe('buildReportQuery', () => {
  it('sends the window as India midnights, with the end day included, and the chosen section', () => {
    const query = new URLSearchParams(buildReportQuery('summary', filters()));
    expect(query.get('section')).toBe('summary');
    expect(query.get('from')).toBe('2026-03-01T00:00:00+05:30');
    expect(query.get('to')).toBe('2026-03-03T00:00:00+05:30');
    expect(query.get('interval')).toBe('hour');
  });

  it('sends only the filters that are set', () => {
    const plain = new URLSearchParams(buildReportQuery('summary', filters()));
    expect(plain.has('stationId')).toBe(false);
    expect(plain.has('lockerSize')).toBe(false);
    expect(plain.has('hourFrom')).toBe(false);
    expect(plain.has('by')).toBe(false);
    const narrowed = new URLSearchParams(buildReportQuery('breakdown', filters({ stationId: 'abc', lockerSize: 'large', hourFrom: '7', hourTo: '17' }), { by: 'station' }));
    expect(narrowed.get('stationId')).toBe('abc');
    expect(narrowed.get('lockerSize')).toBe('large');
    expect(narrowed.get('hourFrom')).toBe('7');
    expect(narrowed.get('hourTo')).toBe('17');
    expect(narrowed.get('by')).toBe('station');
  });

  it('leaves out a half-set hour window instead of sending half of it', () => {
    const query = new URLSearchParams(buildReportQuery('summary', filters({ hourFrom: '7' })));
    expect(query.has('hourFrom')).toBe(false);
    expect(query.has('hourTo')).toBe(false);
  });
});

describe('report sections', () => {
  it('knows exactly the five the backend serves', () => {
    expect([...REPORT_SECTIONS]).toEqual(['summary', 'breakdown', 'customers', 'money-flow', 'export']);
    expect(isReportSection('summary')).toBe(true);
    expect(isReportSection('../../etc')).toBe(false);
  });
});
