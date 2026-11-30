import { describe, expect, it } from 'vitest';
import { lastSeenText, listedKiosks, restartBadge, restartSummaryLine, versionText } from '@/features/kiosk/lib/kiosk-restart-status';
import type { KioskDeviceStatus, KioskRestartSummary } from '@/features/kiosk/types/kiosk.types';

// The words and rules behind the Restart card: the sentence at the top, each kiosk's badge, which kiosks are listed,
// and how long ago a kiosk was seen. Plain functions, so the time is passed in and no test depends on the clock.

const NOW = Date.parse('2026-10-31T10:00:00.000Z');
const ago = (ms: number): string => new Date(NOW - ms).toISOString();
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

function summary(restarted: number, waiting: number, notReporting: number): KioskRestartSummary {
  return { total: restarted + waiting + notReporting, restarted, waiting, notReporting };
}

function device(id: string, restartState: KioskDeviceStatus['restartState']): KioskDeviceStatus {
  return { id, name: `Kiosk ${id}`, stationName: 'Indore Central', status: restartState === null ? 'revoked' : 'active', appVersion: null, lastSeenAt: null, restartState };
}

describe('the sentence at the top of the Restart card', () => {
  it('tells how many kiosks restarted and what the rest are doing', () => {
    expect(restartSummaryLine(summary(2, 0, 1), 4)).toBe('2 of 3 kiosks restarted, 1 not reporting');
    expect(restartSummaryLine(summary(1, 1, 1), 4)).toBe('1 of 3 kiosks restarted, 1 waiting for idle, 1 not reporting');
    expect(restartSummaryLine(summary(0, 2, 0), 4)).toBe('0 of 2 kiosks restarted, 2 waiting for idle');
  });

  it('says so when every kiosk restarted', () => {
    expect(restartSummaryLine(summary(3, 0, 0), 4)).toBe('All 3 kiosks have restarted');
    expect(restartSummaryLine(summary(1, 0, 0), 4)).toBe('The kiosk has restarted');
  });

  it('uses the singular for one kiosk', () => {
    expect(restartSummaryLine(summary(0, 1, 0), 4)).toBe('0 of 1 kiosk restarted, 1 waiting for idle');
  });

  it('says no restart was requested while the restart number is still 0', () => {
    expect(restartSummaryLine(summary(3, 0, 0), 0)).toBe('No restart has been requested yet');
    expect(restartSummaryLine(summary(0, 1, 2), 0)).toBe('No restart has been requested yet');
  });

  it('says no kiosks are registered when there are none', () => {
    expect(restartSummaryLine(summary(0, 0, 0), 4)).toBe('No kiosks are registered yet');
    expect(restartSummaryLine(summary(0, 0, 0), 0)).toBe('No kiosks are registered yet');
  });
});

describe('the badge on each kiosk', () => {
  it('gives each state its own label and tone', () => {
    expect(restartBadge('restarted', 4)).toEqual({ label: 'Restarted', tone: 'success' });
    expect(restartBadge('waiting', 4)).toEqual({ label: 'Waiting for idle', tone: 'warning' });
    expect(restartBadge('not_reporting', 4)).toEqual({ label: 'Not reporting', tone: 'muted' });
  });

  it('says up to date, not restarted, while no restart was ever requested', () => {
    expect(restartBadge('restarted', 0)).toEqual({ label: 'Up to date', tone: 'success' });
  });

  it('does not say a kiosk is waiting for idle when there is nothing to wait for', () => {
    expect(restartBadge('waiting', 0)).toEqual({ label: 'Not reported yet', tone: 'muted' });
    expect(restartBadge('not_reporting', 0)).toEqual({ label: 'Not reporting', tone: 'muted' });
  });
});

describe('which kiosks are listed', () => {
  it('leaves out revoked kiosks and keeps the order the server sent', () => {
    const all = [device('a', 'waiting'), device('b', null), device('c', 'restarted'), device('d', 'not_reporting')];

    expect(listedKiosks(all).map((item) => item.id)).toEqual(['a', 'c', 'd']);
  });

  it('gives an empty list when there is nothing to show', () => {
    expect(listedKiosks([])).toEqual([]);
    expect(listedKiosks([device('x', null)])).toEqual([]);
  });
});

describe('how long ago a kiosk was seen', () => {
  it('says never seen when there is no time', () => {
    expect(lastSeenText(null, NOW)).toBe('Never seen');
  });

  it('says just now for less than a minute', () => {
    expect(lastSeenText(ago(0), NOW)).toBe('Last seen just now');
    expect(lastSeenText(ago(5 * SECOND), NOW)).toBe('Last seen just now');
    expect(lastSeenText(ago(59 * SECOND), NOW)).toBe('Last seen just now');
  });

  it('counts minutes, hours and days, with the singular for one', () => {
    expect(lastSeenText(ago(MINUTE), NOW)).toBe('Last seen 1 minute ago');
    expect(lastSeenText(ago(4 * MINUTE + 30 * SECOND), NOW)).toBe('Last seen 4 minutes ago');
    expect(lastSeenText(ago(59 * MINUTE), NOW)).toBe('Last seen 59 minutes ago');
    expect(lastSeenText(ago(HOUR), NOW)).toBe('Last seen 1 hour ago');
    expect(lastSeenText(ago(5 * HOUR), NOW)).toBe('Last seen 5 hours ago');
    expect(lastSeenText(ago(DAY), NOW)).toBe('Last seen 1 day ago');
    expect(lastSeenText(ago(3 * DAY), NOW)).toBe('Last seen 3 days ago');
  });

  it('treats a time in the future (a clock that is a little off) as just now', () => {
    expect(lastSeenText(new Date(NOW + 90 * SECOND).toISOString(), NOW)).toBe('Last seen just now');
  });

  it('says it is not known when the time cannot be read', () => {
    expect(lastSeenText('not a date', NOW)).toBe('Last seen time not known');
  });
});

describe('the version line on each kiosk', () => {
  it('says which version a kiosk runs', () => {
    expect(versionText('0.1.0')).toBe('Version 0.1.0');
    expect(versionText('1.2.3-beta.1')).toBe('Version 1.2.3-beta.1');
  });

  it('says so when a kiosk has not reported one', () => {
    expect(versionText(null)).toBe('Version not reported');
  });
});
