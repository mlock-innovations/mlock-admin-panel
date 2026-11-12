import { describe, it, expect } from 'vitest';
import { summarizeHours } from '../../features/stations/lib/hours-summary';
import { defaultOperatingHours } from '../../features/stations/lib/station-hours';

describe('summarizeHours', () => {
  it('describes the same hours every day', () => {
    expect(summarizeHours(defaultOperatingHours())).toBe('Every day, 06:00 \u2013 22:00');
  });

  it('says closed when every day is closed', () => {
    const hours = defaultOperatingHours();
    for (const key of Object.keys(hours) as Array<keyof typeof hours>) hours[key] = { ...hours[key], closed: true };
    expect(summarizeHours(hours)).toBe('Closed every day');
  });

  it('says hours vary when open days differ', () => {
    const hours = defaultOperatingHours();
    hours.sunday = { ...hours.sunday, open: '08:00' };
    expect(summarizeHours(hours)).toBe('Hours vary by day');
  });

  it('counts one closed day in the singular', () => {
    const hours = defaultOperatingHours();
    hours.sunday = { ...hours.sunday, closed: true };
    expect(summarizeHours(hours)).toBe('06:00 \u2013 22:00, closed 1 day');
  });

  it('counts several closed days in the plural', () => {
    const hours = defaultOperatingHours();
    hours.saturday = { ...hours.saturday, closed: true };
    hours.sunday = { ...hours.sunday, closed: true };
    expect(summarizeHours(hours)).toBe('06:00 \u2013 22:00, closed 2 days');
  });
});
