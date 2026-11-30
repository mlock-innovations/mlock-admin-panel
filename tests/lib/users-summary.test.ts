import { describe, expect, it } from 'vitest';
import { formatRupees } from '../../utils/formatters';
import { buildUserStats, type UsersSummary } from '../../features/users/lib/users-summary';

const base: UsersSummary = {
  total: 122,
  active: 120,
  suspended: 2,
  newThisWeek: 15,
  incompleteSignups: 60,
  walletHeldPaise: 650000,
  walletHolders: 12,
};

function byKey(summary: UsersSummary) {
  return Object.fromEntries(buildUserStats(summary).map((stat) => [stat.key, stat]));
}

describe('buildUserStats', () => {
  it('returns the five cards in order', () => {
    expect(buildUserStats(base).map((s) => s.key)).toEqual(['total', 'active', 'suspended', 'wallet', 'incomplete']);
  });

  it('shows the total and how many joined this week', () => {
    const { total } = byKey(base);
    expect(total?.value).toBe('122');
    expect(total?.caption).toBe('15 joined this week');
    expect(byKey({ ...base, newThisWeek: 0 })['total']?.caption).toBe('None joined this week');
  });

  it('shows active and suspended as a share of all users', () => {
    const stats = byKey(base);
    expect(stats['active']?.value).toBe('120');
    expect(stats['active']?.caption).toBe('98% of all users');
    expect(stats['suspended']?.value).toBe('2');
    expect(stats['suspended']?.caption).toBe('2% of all users');
  });

  it('turns the suspended card red only when someone is suspended', () => {
    expect(byKey(base)['suspended']?.tone).toBe('danger');
    expect(byKey({ ...base, suspended: 0 })['suspended']?.tone).toBe('success');
  });

  it('formats the wallet total in rupees and words the holder count', () => {
    const wallet = byKey(base)['wallet'];
    expect(wallet?.value).toBe(formatRupees(650000));
    expect(wallet?.caption).toBe('12 users hold a balance');
    expect(byKey({ ...base, walletHolders: 1 })['wallet']?.caption).toBe('1 user holds a balance');
  });

  it('warns about unnamed users only when there are some', () => {
    expect(byKey(base)['incomplete']?.tone).toBe('warning');
    expect(byKey({ ...base, incompleteSignups: 0 })['incomplete']?.tone).toBe('success');
  });

  it('shows 0% instead of dividing by zero when there are no users', () => {
    const empty = byKey({ ...base, total: 0, active: 0, suspended: 0, newThisWeek: 0, incompleteSignups: 0, walletHeldPaise: 0, walletHolders: 0 });
    expect(empty['active']?.caption).toBe('0% of all users');
    expect(empty['suspended']?.caption).toBe('0% of all users');
    expect(empty['wallet']?.caption).toBe('0 users hold a balance');
  });
});
