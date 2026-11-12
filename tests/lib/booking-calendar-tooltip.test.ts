import { describe, expect, it } from 'vitest';
import { buildMonthGrid, cellTooltip } from '@/features/users/lib/booking-calendar';

describe('cellTooltip', () => {
  it('names the day and how many bookings it had', () => {
    const weeks = buildMonthGrid(2026, 10, [
      { date: '2026-10-07', booking_count: 7 },
      { date: '2026-10-13', booking_count: 1 },
    ]);
    const find = (date: string) => weeks.flat().find((cell) => cell?.date === date);
    const seven = find('2026-10-07');
    const one = find('2026-10-13');
    const none = find('2026-10-01');
    expect(seven && cellTooltip(seven)).toBe('Wed 7 Oct 2026 \u00b7 7 bookings');
    expect(one && cellTooltip(one)).toBe('Tue 13 Oct 2026 \u00b7 1 booking');
    expect(none && cellTooltip(none)).toBe('Thu 1 Oct 2026 \u00b7 No bookings');
  });
});
