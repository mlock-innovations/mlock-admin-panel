import { describe, expect, it } from 'vitest';
import { buildBookingStats, type BookingsSummary } from '../../features/bookings/lib/bookings-summary';

const base: BookingsSummary = {
  total: 42,
  createdToday: 3,
  active: 2,
  confirmed: 1,
  completed: 30,
  cancelled: 4,
  expired: 2,
  disputed: 1,
};

function byKey(summary: BookingsSummary) {
  return Object.fromEntries(buildBookingStats(summary).map((stat) => [stat.key, stat]));
}

describe('buildBookingStats', () => {
  it('returns the five cards in order', () => {
    expect(buildBookingStats(base).map((s) => s.key)).toEqual(['total', 'active', 'completed', 'closed', 'disputed']);
  });

  it('shows the total and how many were created today', () => {
    const { total } = byKey(base);
    expect(total?.value).toBe('42');
    expect(total?.caption).toBe('3 created today');
    expect(byKey({ ...base, createdToday: 0 })['total']?.caption).toBe('None created today');
  });

  it('shows active bookings and how many confirmed ones are waiting to start', () => {
    const active = byKey(base)['active'];
    expect(active?.value).toBe('2');
    expect(active?.caption).toBe('1 confirmed, waiting to start');
    expect(active?.tone).toBe('success');
    const idle = byKey({ ...base, active: 0, confirmed: 0 })['active'];
    expect(idle?.caption).toBe('None waiting to start');
    expect(idle?.tone).toBe('neutral');
  });

  it('shows completed as a share of all bookings', () => {
    const completed = byKey(base)['completed'];
    expect(completed?.value).toBe('30');
    expect(completed?.caption).toBe('71% of all bookings');
  });

  it('adds cancelled and expired together and shows their share', () => {
    const closed = byKey(base)['closed'];
    expect(closed?.value).toBe('6');
    expect(closed?.caption).toBe('14% of all bookings');
  });

  it('flags disputes only when there are some', () => {
    const open = byKey(base)['disputed'];
    expect(open?.value).toBe('1');
    expect(open?.caption).toBe('Needs your review');
    expect(open?.tone).toBe('warning');
    const none = byKey({ ...base, disputed: 0 })['disputed'];
    expect(none?.caption).toBe('None open');
    expect(none?.tone).toBe('success');
  });

  it('shows 0% instead of dividing by zero when there are no bookings', () => {
    const empty = byKey({ total: 0, createdToday: 0, active: 0, confirmed: 0, completed: 0, cancelled: 0, expired: 0, disputed: 0 });
    expect(empty['total']?.value).toBe('0');
    expect(empty['completed']?.caption).toBe('0% of all bookings');
    expect(empty['closed']?.caption).toBe('0% of all bookings');
  });
});
