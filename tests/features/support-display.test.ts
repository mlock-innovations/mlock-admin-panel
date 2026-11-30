import { describe, expect, it } from 'vitest';
import {
  buildStatusTabs,
  buildSummaryItems,
  formatWaiting,
  isActive,
  isStale,
  priorityLabel,
  priorityTone,
  staleLabel,
  statusLabel,
  statusTone,
} from '@/features/support/lib/support-display';
import type { TicketSummary } from '@/features/support/types/support.types';

const NOW = new Date('2026-10-25T12:00:00.000Z');
const hoursAgo = (hours: number): string => new Date(NOW.getTime() - hours * 3_600_000).toISOString();

const SUMMARY: TicketSummary = {
  open: 3, in_progress: 2, resolved: 7, closed: 4, unassigned: 2,
  priority: { low: 1, medium: 2, high: 1, urgent: 1 },
  oldest_active_at: hoursAgo(100), resolved_30d: 6, avg_resolution_minutes: 90,
};

describe('labels and tones', () => {
  it('in progress is never green, because green reads as done', () => {
    expect([statusLabel('open'), statusTone('open')]).toEqual(['Open', 'warning']);
    expect([statusLabel('in_progress'), statusTone('in_progress')]).toEqual(['In progress', 'info']);
    expect([statusLabel('resolved'), statusTone('resolved')]).toEqual(['Resolved', 'success']);
    expect([statusLabel('closed'), statusTone('closed')]).toEqual(['Closed', 'neutral']);
  });

  it('uses the four priorities the database has', () => {
    expect([priorityLabel('urgent'), priorityTone('urgent')]).toEqual(['Urgent', 'danger']);
    expect([priorityLabel('high'), priorityTone('high')]).toEqual(['High', 'warning']);
    expect([priorityLabel('medium'), priorityTone('medium')]).toEqual(['Medium', 'info']);
    expect([priorityLabel('low'), priorityTone('low')]).toEqual(['Low', 'neutral']);
  });

  it('shows an unknown value as it is, in a calm tone', () => {
    expect([statusLabel('on_hold'), statusTone('on_hold')]).toEqual(['on hold', 'neutral']);
    expect([priorityLabel('normal'), priorityTone('normal')]).toEqual(['normal', 'neutral']);
  });

  it('knows which statuses still need work', () => {
    expect(['open', 'in_progress'].every(isActive)).toBe(true);
    expect(['resolved', 'closed'].some(isActive)).toBe(false);
  });
});

describe('waiting time', () => {
  it('writes minutes, hours and days', () => {
    expect([0, 45, 59.6, 90, 1439, 1440, 2900, 6000].map(formatWaiting)).toEqual(['0 min', '45 min', '1 h', '1 h', '23 h', '1 day', '2 days', '4 days']);
    expect(formatWaiting(-5)).toBe('0 min');
    expect(formatWaiting(Number.NaN)).toBe('\u2014');
  });

  it('marks only active tickets older than 72 hours as stale', () => {
    expect(isStale({ status: 'open', created_at: hoursAgo(73) }, NOW)).toBe(true);
    expect(isStale({ status: 'in_progress', created_at: hoursAgo(71) }, NOW)).toBe(false);
    expect(isStale({ status: 'resolved', created_at: hoursAgo(500) }, NOW)).toBe(false);
  });

  it('words the stale marker', () => {
    expect(staleLabel({ status: 'open', created_at: hoursAgo(100) }, NOW)).toBe('Waiting 4 days');
    expect(staleLabel({ status: 'open', created_at: hoursAgo(10) }, NOW)).toBeNull();
  });
});

describe('buildSummaryItems', () => {
  it('shows dashes until the numbers arrive', () => {
    const items = buildSummaryItems(null, NOW);
    expect(items.map((i) => i.key)).toEqual(['active', 'unassigned', 'urgent', 'waiting', 'resolution']);
    expect(items.every((i) => i.value === '\u2014')).toBe(true);
  });

  it('adds up the queue', () => {
    const [active, unassigned, urgent, waiting, resolution] = buildSummaryItems(SUMMARY, NOW);
    expect(active).toMatchObject({ value: '5', caption: '3 open, 2 in progress', tone: 'warning' });
    expect(unassigned).toMatchObject({ value: '2', tone: 'warning' });
    expect(urgent).toMatchObject({ value: '2', caption: '1 urgent, 1 high', tone: 'danger' });
    expect(waiting).toMatchObject({ value: '4 days', tone: 'warning' });
    expect(resolution).toMatchObject({ value: '1 h', caption: '6 resolved in the last 30 days' });
  });

  it('is calm when nothing is waiting', () => {
    const quiet: TicketSummary = { ...SUMMARY, open: 0, in_progress: 0, unassigned: 0, priority: { low: 0, medium: 0, high: 0, urgent: 0 }, oldest_active_at: null, avg_resolution_minutes: null };
    const [active, unassigned, urgent, waiting, resolution] = buildSummaryItems(quiet, NOW);
    expect([active?.tone, unassigned?.tone, urgent?.tone]).toEqual(['success', 'success', 'success']);
    expect(waiting).toMatchObject({ value: '\u2014', caption: 'No active tickets', tone: 'neutral' });
    expect(resolution?.value).toBe('\u2014');
  });
});

describe('buildStatusTabs', () => {
  it('counts every tab from the summary', () => {
    const tabs = buildStatusTabs(SUMMARY);
    expect(tabs.map((t) => t.value)).toEqual(['active', 'open', 'in_progress', 'resolved', 'closed', 'all']);
    expect(tabs.map((t) => t.count)).toEqual([5, 3, 2, 7, 4, 16]);
  });

  it('shows no counts until the summary arrives', () => {
    expect(buildStatusTabs(null).every((t) => t.count === undefined)).toBe(true);
  });
});
