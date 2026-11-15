import type { ChipOption } from '@/components/shared/FilterChips';
import type { Tone } from '@/components/shared/tone';
import type { TicketSummary } from '../types/support.types';
import type { AssignmentFilter, PriorityFilter, StatusTab } from './support-query';

const NONE = '\u2014';

// An active ticket waiting longer than this is flagged as stale.
export const STALE_AFTER_HOURS = 72;

const STATUS_LABELS: Record<string, string> = { open: 'Open', in_progress: 'In progress', resolved: 'Resolved', closed: 'Closed' };
// In progress is blue, not green: green would read as "done".
const STATUS_TONES: Record<string, Tone> = { open: 'warning', in_progress: 'info', resolved: 'success', closed: 'neutral' };
const PRIORITY_LABELS: Record<string, string> = { low: 'Low', medium: 'Medium', high: 'High', urgent: 'Urgent' };
const PRIORITY_TONES: Record<string, Tone> = { low: 'neutral', medium: 'info', high: 'warning', urgent: 'danger' };

export function statusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status.replace(/_/g, ' ');
}
export function statusTone(status: string): Tone {
  return STATUS_TONES[status] ?? 'neutral';
}
export function priorityLabel(priority: string): string {
  return PRIORITY_LABELS[priority] ?? priority;
}
export function priorityTone(priority: string): Tone {
  return PRIORITY_TONES[priority] ?? 'neutral';
}

/** A ticket someone still has to deal with. */
export function isActive(status: string): boolean {
  return status === 'open' || status === 'in_progress';
}

/** A short span of time: "45 min", "5 h", "4 days". */
export function formatWaiting(minutes: number): string {
  if (!Number.isFinite(minutes)) return NONE;
  const total = Math.max(0, Math.round(minutes));
  if (total < 60) return `${total} min`;
  if (total < 1440) return `${Math.floor(total / 60)} h`;
  const days = Math.floor(total / 1440);
  return `${days} ${days === 1 ? 'day' : 'days'}`;
}

export function isStale(ticket: { status: string; created_at: string }, now: Date = new Date()): boolean {
  return isActive(ticket.status) && now.getTime() - Date.parse(ticket.created_at) > STALE_AFTER_HOURS * 3_600_000;
}

/** "Waiting 4 days" for a stale ticket, otherwise null. */
export function staleLabel(ticket: { status: string; created_at: string }, now: Date = new Date()): string | null {
  if (!isStale(ticket, now)) return null;
  return 'Waiting ' + formatWaiting((now.getTime() - Date.parse(ticket.created_at)) / 60_000);
}

export interface SummaryItem {
  key: 'active' | 'unassigned' | 'urgent' | 'waiting' | 'resolution';
  label: string;
  value: string;
  caption: string;
  tone: Tone;
}

function item(key: SummaryItem['key'], label: string, value: string, caption: string, tone: Tone): SummaryItem {
  return { key, label, value, caption, tone };
}

// The five figures above the list. Dashes while the numbers load.
export function buildSummaryItems(summary: TicketSummary | null, now: Date = new Date()): SummaryItem[] {
  if (!summary) {
    return [
      item('active', 'Active tickets', NONE, '', 'neutral'),
      item('unassigned', 'Unassigned', NONE, '', 'neutral'),
      item('urgent', 'Urgent and high', NONE, '', 'neutral'),
      item('waiting', 'Longest wait', NONE, '', 'neutral'),
      item('resolution', 'Typical time to resolve', NONE, '', 'neutral'),
    ];
  }
  const active = summary.open + summary.in_progress;
  const { urgent, high } = summary.priority;
  const waitingMinutes = summary.oldest_active_at ? (now.getTime() - Date.parse(summary.oldest_active_at)) / 60_000 : null;
  return [
    item('active', 'Active tickets', String(active), `${summary.open} open, ${summary.in_progress} in progress`, active > 0 ? 'warning' : 'success'),
    item('unassigned', 'Unassigned', String(summary.unassigned), 'Active tickets nobody owns', summary.unassigned > 0 ? 'warning' : 'success'),
    item('urgent', 'Urgent and high', String(urgent + high), `${urgent} urgent, ${high} high`, urgent > 0 ? 'danger' : high > 0 ? 'warning' : 'success'),
    item(
      'waiting',
      'Longest wait',
      waitingMinutes === null ? NONE : formatWaiting(waitingMinutes),
      waitingMinutes === null ? 'No active tickets' : 'Oldest active ticket',
      waitingMinutes !== null && waitingMinutes > STALE_AFTER_HOURS * 60 ? 'warning' : 'neutral',
    ),
    item(
      'resolution',
      'Typical time to resolve',
      summary.avg_resolution_minutes === null ? NONE : formatWaiting(summary.avg_resolution_minutes),
      `${summary.resolved_30d} resolved in the last 30 days`,
      'neutral',
    ),
  ];
}

function tab(value: StatusTab, label: string, count: number | undefined, tone: Tone | undefined): ChipOption<StatusTab> {
  return { value, label, ...(count === undefined ? {} : { count }), ...(tone === undefined ? {} : { tone }) };
}

export function buildStatusTabs(summary: TicketSummary | null): ChipOption<StatusTab>[] {
  return [
    tab('active', 'Active', summary ? summary.open + summary.in_progress : undefined, undefined),
    tab('open', 'Open', summary?.open, statusTone('open')),
    tab('in_progress', 'In progress', summary?.in_progress, statusTone('in_progress')),
    tab('resolved', 'Resolved', summary?.resolved, statusTone('resolved')),
    tab('closed', 'Closed', summary?.closed, statusTone('closed')),
    tab('all', 'All', summary ? summary.open + summary.in_progress + summary.resolved + summary.closed : undefined, undefined),
  ];
}

export const PRIORITY_FILTER_OPTIONS: ChipOption<PriorityFilter>[] = [
  { value: 'all', label: 'Any priority' },
  { value: 'urgent', label: 'Urgent', tone: priorityTone('urgent') },
  { value: 'high', label: 'High', tone: priorityTone('high') },
  { value: 'medium', label: 'Medium', tone: priorityTone('medium') },
  { value: 'low', label: 'Low', tone: priorityTone('low') },
];

export const ASSIGNMENT_FILTER_OPTIONS: ChipOption<AssignmentFilter>[] = [
  { value: 'any', label: 'Anyone' },
  { value: 'none', label: 'Unassigned' },
];
