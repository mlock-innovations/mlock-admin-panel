// ─── Notifications summary cards ──────────────────────────────────────────────
// Pure logic for the cards at the top of the Notifications page: turns the totals
// from the backend into the text, value and colour of each card. The screen
// component adds the icons. No React, no network, so it can be tested directly.

import type { Tone } from '../../../components/shared/tone';

/** The totals returned by GET /admin-panel/notifications/summary. */
export interface NotificationsSummary {
  total: number;
  sentToday: number;
  push: number;
  email: number;
  sms: number;
  failed: number;
  read: number;
}

export type NotificationStatKey = 'total' | 'today' | 'push' | 'email' | 'read';

export interface NotificationStat {
  key: NotificationStatKey;
  label: string;
  value: string;
  caption: string;
  tone: Tone;
}

const EMPTY_CAPTION = 'No notifications yet';

/** Whole-number percentage of `part` in `whole`, or null when `whole` is zero. */
export function percentOf(part: number, whole: number): number | null {
  if (whole <= 0) return null;
  return Math.round((part / whole) * 100);
}

/** 1234567 -> "12,34,567" (Indian digit grouping). */
function formatCount(count: number): string {
  return count.toLocaleString('en-IN');
}

function shareCaption(part: number, whole: number): string {
  const percent = percentOf(part, whole);
  return percent === null ? EMPTY_CAPTION : `${percent}% of all`;
}

export function buildNotificationStats(summary: NotificationsSummary): NotificationStat[] {
  const { total, sentToday, push, email, failed, read } = summary;
  const readPercent = percentOf(read, total);

  return [
    {
      key: 'total',
      label: 'Total sent',
      value: formatCount(total),
      caption: failed > 0 ? `${formatCount(failed)} failed` : 'None failed',
      tone: failed > 0 ? 'warning' : 'info',
    },
    {
      key: 'today',
      label: 'Sent today',
      value: formatCount(sentToday),
      caption: sentToday > 0 ? 'Sent since midnight' : 'Nothing sent today',
      tone: sentToday > 0 ? 'info' : 'neutral',
    },
    {
      key: 'push',
      label: 'Push',
      value: formatCount(push),
      caption: shareCaption(push, total),
      tone: 'info',
    },
    {
      key: 'email',
      label: 'Email',
      value: formatCount(email),
      caption: shareCaption(email, total),
      tone: 'warning',
    },
    {
      key: 'read',
      label: 'Read rate',
      value: readPercent === null ? '—' : `${readPercent}%`,
      caption: readPercent === null ? EMPTY_CAPTION : `${formatCount(read)} of ${formatCount(total)} read`,
      tone: read > 0 ? 'success' : 'neutral',
    },
  ];
}
