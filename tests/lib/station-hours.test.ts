import { describe, expect, it } from 'vitest';
import { DAYS, defaultOperatingHours, formatDayHours } from '../../features/stations/lib/station-hours';

describe('DAYS', () => {
  it('lists the seven days Monday to Sunday', () => {
    expect(DAYS.map(([key]) => key)).toEqual(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']);
  });
});

describe('defaultOperatingHours', () => {
  it('opens every day 06:00 to 22:00', () => {
    const hours = defaultOperatingHours();
    for (const [key] of DAYS) expect(hours[key]).toEqual({ open: '06:00', close: '22:00', closed: false });
  });
  it('returns independent objects', () => {
    const first = defaultOperatingHours();
    first.monday.open = '09:00';
    expect(first.tuesday.open).toBe('06:00');
    expect(defaultOperatingHours().monday.open).toBe('06:00');
  });
});

describe('formatDayHours', () => {
  it('shows a dash when the day is missing', () => {
    expect(formatDayHours(undefined)).toBe('\u2014');
  });
  it('shows Closed for a closed day', () => {
    expect(formatDayHours({ open: '06:00', close: '22:00', closed: true })).toBe('Closed');
  });
  it('shows the open range', () => {
    expect(formatDayHours({ open: '06:30', close: '22:00', closed: false })).toBe('06:30 \u2013 22:00');
  });
});
