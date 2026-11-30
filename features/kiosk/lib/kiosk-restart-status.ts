import type { KioskDeviceStatus, KioskRestartState, KioskRestartSummary } from '../types/kiosk.types';

// The words and rules behind the Restart card. Plain functions, so they can be tested without a screen or a clock.

export type RestartBadgeTone = 'success' | 'warning' | 'muted';

export interface RestartBadge {
  label: string;
  tone: RestartBadgeTone;
}

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

function countOf(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

/**
 * The sentence at the top of the card. While the restart number is still 0 nobody has asked for a restart, so no
 * kiosk can be said to have restarted, even though every kiosk already matches the number.
 */
export function restartSummaryLine(summary: KioskRestartSummary, restartNumber: number): string {
  if (summary.total === 0) return 'No kiosks are registered yet';
  if (restartNumber === 0) return 'No restart has been requested yet';
  if (summary.restarted === summary.total) {
    return summary.total === 1 ? 'The kiosk has restarted' : `All ${summary.total} kiosks have restarted`;
  }
  const parts = [`${summary.restarted} of ${countOf(summary.total, 'kiosk', 'kiosks')} restarted`];
  if (summary.waiting > 0) parts.push(`${summary.waiting} waiting for idle`);
  if (summary.notReporting > 0) parts.push(`${summary.notReporting} not reporting`);
  return parts.join(', ');
}

/** The label and colour of one kiosk's badge. */
export function restartBadge(state: KioskRestartState, restartNumber: number): RestartBadge {
  switch (state) {
    case 'restarted':
      return restartNumber === 0 ? { label: 'Up to date', tone: 'success' } : { label: 'Restarted', tone: 'success' };
    case 'waiting':
      return restartNumber === 0 ? { label: 'Not reported yet', tone: 'muted' } : { label: 'Waiting for idle', tone: 'warning' };
    case 'not_reporting':
      return { label: 'Not reporting', tone: 'muted' };
  }
}

/** The kiosks to show. A revoked kiosk has no restart state and is left out. The order the server sent is kept. */
export function listedKiosks(devices: readonly KioskDeviceStatus[]): KioskDeviceStatus[] {
  return devices.filter((device) => device.restartState !== null);
}

/** The line that says which version of the kiosk software a kiosk runs. A kiosk that never reported one says so. */
export function versionText(appVersion: string | null): string {
  return appVersion === null ? 'Version not reported' : `Version ${appVersion}`;
}

/** How long ago a kiosk was seen. The time now is passed in, so the answer never depends on the clock. */
export function lastSeenText(lastSeenAt: string | null, now: number): string {
  if (lastSeenAt === null) return 'Never seen';
  const seen = Date.parse(lastSeenAt);
  if (Number.isNaN(seen)) return 'Last seen time not known';
  const elapsed = now - seen;
  if (elapsed < MINUTE) return 'Last seen just now';
  if (elapsed < HOUR) return `Last seen ${countOf(Math.floor(elapsed / MINUTE), 'minute', 'minutes')} ago`;
  if (elapsed < DAY) return `Last seen ${countOf(Math.floor(elapsed / HOUR), 'hour', 'hours')} ago`;
  return `Last seen ${countOf(Math.floor(elapsed / DAY), 'day', 'days')} ago`;
}

/**
 * Whether the "Restart requested" message is still true. It stays while nothing can say the restart is over (no kiosk
 * list yet, or a list that is not newer than the click), and goes once no kiosk is waiting. Kiosks that are not
 * reporting are not in the middle of a restart, so they do not keep it on screen.
 */
export function restartNoticeVisible(requestedAt: number | null, list: { receivedAt: number; summary: KioskRestartSummary } | null): boolean {
  if (requestedAt === null) return false;
  if (list === null) return true;
  if (list.receivedAt <= requestedAt) return true;
  return list.summary.waiting > 0;
}
