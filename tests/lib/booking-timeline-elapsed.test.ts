import { describe, expect, it } from 'vitest';
import { elapsedBetween, formatElapsed, statusChangeLabel } from '../../features/bookings/lib/booking-timeline';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

describe('statusChangeLabel', () => {
  it('shows a real change', () => {
    expect(statusChangeLabel('pending', 'confirmed')).toBe('pending \u2192 confirmed');
  });

  it('returns null when the status did not change or one side is missing', () => {
    expect(statusChangeLabel('active', 'active')).toBeNull();
    expect(statusChangeLabel(null, 'active')).toBeNull();
    expect(statusChangeLabel('active', null)).toBeNull();
  });
});

describe('formatElapsed', () => {
  it('says under 1 min for short gaps', () => {
    expect(formatElapsed(0)).toBe('under 1 min');
    expect(formatElapsed(59_000)).toBe('under 1 min');
  });

  it('shows minutes below an hour', () => {
    expect(formatElapsed(5 * MINUTE)).toBe('5 min');
  });

  it('shows hours with the leftover minutes', () => {
    expect(formatElapsed(HOUR + 5 * MINUTE)).toBe('1h 5m');
    expect(formatElapsed(2 * HOUR)).toBe('2h');
  });

  it('shows days with the leftover hours', () => {
    expect(formatElapsed(2 * DAY + 3 * HOUR)).toBe('2d 3h');
    expect(formatElapsed(DAY)).toBe('1d');
  });

  it('returns an empty string for a negative or invalid gap', () => {
    expect(formatElapsed(-1)).toBe('');
    expect(formatElapsed(Number.NaN)).toBe('');
  });
});

describe('elapsedBetween', () => {
  it('gives the first event nothing and the rest the gap since the one before', () => {
    const events = [
      { created_at: '2026-10-05T10:00:00Z' },
      { created_at: '2026-10-05T10:05:00Z' },
      { created_at: '2026-10-05T11:05:00Z' },
    ];
    expect(elapsedBetween(events)).toEqual([null, '5 min', '1h']);
  });

  it('gives null when a time cannot be read', () => {
    expect(elapsedBetween([{ created_at: '2026-10-05T10:00:00Z' }, { created_at: 'not a date' }])).toEqual([null, null]);
  });
});
