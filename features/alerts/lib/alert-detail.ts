import type { Tone } from '../../../components/shared/tone';
import { formatRupees } from '../../../utils/formatters';
import { alertAmountPaise } from './alert-actions';

export interface TimelineSource {
  created_at: string;
  acknowledged_at: string | null;
  resolved_at: string | null;
  sla_breached: boolean | null;
  sla_deadline_at: string | null;
}

export interface TimelineEvent {
  key: 'raised' | 'acknowledged' | 'resolved' | 'deadline';
  label: string;
  at: string;
  tone: Tone;
}

// The amount as rupees, or null when there is no real amount. An amount of 0 is treated as "no amount" so the screen shows a dash, not 0.00.
export function alertAmountLabel(value: number | string | null): string | null {
  const paise = alertAmountPaise(value);
  return paise === null || paise === 0 ? null : formatRupees(paise);
}

function timeOf(iso: string): number {
  const parsed = Date.parse(iso);
  return Number.isNaN(parsed) ? Number.MAX_SAFE_INTEGER : parsed;
}

// What happened to the alert and when, oldest first. A missed response deadline appears at the time it passed.
export function alertTimeline(alert: TimelineSource): TimelineEvent[] {
  const events: TimelineEvent[] = [{ key: 'raised', label: 'Raised', at: alert.created_at, tone: 'warning' }];
  if (alert.acknowledged_at) events.push({ key: 'acknowledged', label: 'Acknowledged', at: alert.acknowledged_at, tone: 'info' });
  if (alert.resolved_at) events.push({ key: 'resolved', label: 'Resolved', at: alert.resolved_at, tone: 'success' });
  if (alert.sla_breached === true && alert.sla_deadline_at) {
    events.push({ key: 'deadline', label: 'Response deadline missed', at: alert.sla_deadline_at, tone: 'danger' });
  }
  return events.sort((a, b) => timeOf(a.at) - timeOf(b.at));
}
