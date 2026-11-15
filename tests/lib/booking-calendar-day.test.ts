import { describe, expect, it } from 'vitest';
import { dayHeading, istDayWindow } from '@/features/users/lib/booking-calendar';

describe('istDayWindow', () => {
  it('covers exactly one day in India time', () => {
    expect(istDayWindow('2026-10-07')).toEqual({
      fromDate: '2026-10-06T18:30:00.000Z',
      toDate: '2026-10-07T18:29:59.999Z',
    });
  });

  it('works on month and year ends and on a leap day', () => {
    expect(istDayWindow('2026-12-31')).toEqual({ fromDate: '2026-12-30T18:30:00.000Z', toDate: '2026-12-31T18:29:59.999Z' });
    expect(istDayWindow('2028-02-29')).toEqual({ fromDate: '2028-02-28T18:30:00.000Z', toDate: '2028-02-29T18:29:59.999Z' });
  });

  it.each(['2026-02-30', '2027-02-29', '2026-13-01', '2026-00-10', '2026-1-5', 'abc', ''])('rejects %j', (text) => {
    expect(istDayWindow(text)).toBeNull();
  });

  it('makes the next day start right after the previous one ends', () => {
    const first = istDayWindow('2026-10-07');
    const second = istDayWindow('2026-10-08');
    expect(first && second && new Date(second.fromDate).getTime() - new Date(first.toDate).getTime()).toBe(1);
  });
});

describe('dayHeading', () => {
  it('names the weekday, day, month and year', () => {
    expect(dayHeading('2026-10-07')).toBe('Wed 7 Oct 2026');
    expect(dayHeading('2026-10-01')).toBe('Thu 1 Oct 2026');
    expect(dayHeading('2028-02-29')).toBe('Tue 29 Feb 2028');
  });

  it('returns the text unchanged when it is not a real date', () => {
    expect(dayHeading('2026-02-30')).toBe('2026-02-30');
  });
});
