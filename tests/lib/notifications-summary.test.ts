import { describe, expect, it } from 'vitest';
import { buildNotificationStats, percentOf, type NotificationsSummary } from '../../features/notifications/lib/notifications-summary';

const BASE: NotificationsSummary = { total: 6, sentToday: 4, push: 3, email: 2, sms: 1, failed: 1, read: 1 };

function stat(summary: NotificationsSummary, key: string) {
  const found = buildNotificationStats(summary).find((s) => s.key === key);
  if (!found) throw new Error(`no stat ${key}`);
  return found;
}

describe('percentOf', () => {
  it('rounds to a whole percent', () => {
    expect(percentOf(1, 3)).toBe(33);
    expect(percentOf(2, 3)).toBe(67);
    expect(percentOf(0, 5)).toBe(0);
    expect(percentOf(5, 5)).toBe(100);
  });

  it('returns null instead of dividing by zero', () => {
    expect(percentOf(1, 0)).toBeNull();
    expect(percentOf(0, 0)).toBeNull();
  });
});

describe('buildNotificationStats', () => {
  it('returns the five cards in order with their labels', () => {
    const stats = buildNotificationStats(BASE);
    expect(stats.map((s) => s.key)).toEqual(['total', 'today', 'push', 'email', 'read']);
    expect(stats.map((s) => s.label)).toEqual(['Total sent', 'Sent today', 'Push', 'Email', 'Read rate']);
  });

  it('total card: groups digits the Indian way and mentions failures', () => {
    expect(stat({ ...BASE, total: 1234567 }, 'total').value).toBe('12,34,567');
    const failed = stat(BASE, 'total');
    expect(failed.caption).toBe('1 failed');
    expect(failed.tone).toBe('warning');
    const clean = stat({ ...BASE, failed: 0 }, 'total');
    expect(clean.caption).toBe('None failed');
    expect(clean.tone).toBe('info');
  });

  it('today card: says so when nothing was sent', () => {
    const some = stat(BASE, 'today');
    expect(some.value).toBe('4');
    expect(some.caption).toBe('Sent since midnight');
    expect(some.tone).toBe('info');
    const none = stat({ ...BASE, sentToday: 0 }, 'today');
    expect(none.value).toBe('0');
    expect(none.caption).toBe('Nothing sent today');
    expect(none.tone).toBe('neutral');
  });

  it('push and email cards: show their share of all notifications', () => {
    expect(stat(BASE, 'push').value).toBe('3');
    expect(stat(BASE, 'push').caption).toBe('50% of all');
    expect(stat(BASE, 'push').tone).toBe('info');
    expect(stat(BASE, 'email').value).toBe('2');
    expect(stat(BASE, 'email').caption).toBe('33% of all');
    expect(stat(BASE, 'email').tone).toBe('warning');
  });

  it('read rate card: percent of all notifications, with the counts in the caption', () => {
    const quarter = stat({ ...BASE, total: 4, read: 1 }, 'read');
    expect(quarter.value).toBe('25%');
    expect(quarter.caption).toBe('1 of 4 read');
    expect(quarter.tone).toBe('success');
    const zeroRead = stat({ ...BASE, total: 5, read: 0 }, 'read');
    expect(zeroRead.value).toBe('0%');
    expect(zeroRead.tone).toBe('neutral');
  });

  it('handles an empty table without NaN or divide-by-zero', () => {
    const empty: NotificationsSummary = { total: 0, sentToday: 0, push: 0, email: 0, sms: 0, failed: 0, read: 0 };
    for (const s of buildNotificationStats(empty)) {
      expect(s.value).not.toMatch(/NaN|Infinity/);
      expect(s.caption).not.toMatch(/NaN|Infinity/);
    }
    expect(stat(empty, 'push').caption).toBe('No notifications yet');
    expect(stat(empty, 'email').caption).toBe('No notifications yet');
    expect(stat(empty, 'read').value).toBe('—');
    expect(stat(empty, 'read').caption).toBe('No notifications yet');
    expect(stat(empty, 'read').tone).toBe('neutral');
  });
});
