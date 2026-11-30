import { describe, expect, it } from 'vitest';
import { buildMonthGrid, cellLabel, monthTotal, shadeLevel } from '@/features/users/lib/booking-calendar';

function dayNumbers(week: ReturnType<typeof buildMonthGrid>[number] | undefined): (number | null)[] {
  return (week ?? []).map((cell) => cell?.day ?? null);
}

describe('buildMonthGrid layout', () => {
  it('starts weeks on Monday and pads the first and last week with blanks', () => {
    // 1 Oct 2026 is a Thursday, so three blanks come first.
    const weeks = buildMonthGrid(2026, 10, []);
    expect(weeks).toHaveLength(5);
    expect(dayNumbers(weeks[0])).toEqual([null, null, null, 1, 2, 3, 4]);
    expect(dayNumbers(weeks[4])).toEqual([26, 27, 28, 29, 30, 31, null]);
  });

  it('needs no blanks when a 28 day month starts on a Monday', () => {
    // 1 Feb 2027 is a Monday.
    const weeks = buildMonthGrid(2027, 2, []);
    expect(weeks).toHaveLength(4);
    expect(weeks.flat().every((cell) => cell !== null)).toBe(true);
    expect(dayNumbers(weeks[0])[0]).toBe(1);
  });

  it('knows a leap February has 29 days', () => {
    // 1 Feb 2028 is a Tuesday.
    const weeks = buildMonthGrid(2028, 2, []);
    expect(weeks.flat().filter((cell) => cell !== null)).toHaveLength(29);
    expect(dayNumbers(weeks[0])).toEqual([null, 1, 2, 3, 4, 5, 6]);
    expect(weeks).toHaveLength(5);
  });
});

describe('buildMonthGrid counts', () => {
  it('fills counts and shades, and ignores days from other months', () => {
    const weeks = buildMonthGrid(2026, 10, [
      { date: '2026-10-14', booking_count: 2 },
      { date: '2026-10-15', booking_count: 4 },
      { date: '2026-09-30', booking_count: 9 },
      { date: '2026-11-01', booking_count: 9 },
    ]);
    const find = (date: string) => weeks.flat().find((cell) => cell?.date === date);
    expect(find('2026-10-14')).toMatchObject({ day: 14, count: 2, level: 2 });
    expect(find('2026-10-15')).toMatchObject({ day: 15, count: 4, level: 4 });
    expect(find('2026-10-16')).toMatchObject({ count: 0, level: 0 });
    expect(monthTotal(weeks)).toBe(6);
  });
});

describe('shadeLevel', () => {
  it.each([
    [0, 4, 0],
    [1, 4, 1],
    [2, 4, 2],
    [3, 4, 3],
    [4, 4, 4],
    [5, 0, 0],
  ])('count %i of max %i is level %i', (count, max, level) => {
    expect(shadeLevel(count, max)).toBe(level);
  });
});

describe('cellLabel', () => {
  it('says how many bookings a day had', () => {
    const weeks = buildMonthGrid(2026, 10, [
      { date: '2026-10-12', booking_count: 2 },
      { date: '2026-10-13', booking_count: 1 },
    ]);
    const find = (date: string) => weeks.flat().find((cell) => cell?.date === date);
    const two = find('2026-10-12');
    const one = find('2026-10-13');
    const none = find('2026-10-11');
    expect(two && cellLabel(two)).toBe('12 Oct \u00b7 2 bookings');
    expect(one && cellLabel(one)).toBe('13 Oct \u00b7 1 booking');
    expect(none && cellLabel(none)).toBe('11 Oct \u00b7 No bookings');
  });
});
