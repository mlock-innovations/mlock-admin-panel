import { describe, expect, it } from 'vitest';
import { alertAmountLabel, alertTimeline } from '../../features/alerts/lib/alert-detail';

const base = {
  created_at: '2026-10-01T10:00:00.000Z',
  acknowledged_at: null,
  resolved_at: null,
  sla_breached: false,
  sla_deadline_at: null,
};

describe('alertAmountLabel', () => {
  it('shows nothing when there is no real amount', () => {
    expect(alertAmountLabel(null)).toBeNull();
    expect(alertAmountLabel(0)).toBeNull();
    expect(alertAmountLabel('0')).toBeNull();
    expect(alertAmountLabel('abc')).toBeNull();
  });

  it('shows rupees for a real amount, from a number or from text', () => {
    expect(alertAmountLabel(300)).toBe('\u20b93.00');
    expect(alertAmountLabel('300')).toBe('\u20b93.00');
  });
});

describe('alertTimeline', () => {
  it('always starts with when the alert was raised', () => {
    expect(alertTimeline(base)).toEqual([{ key: 'raised', label: 'Raised', at: base.created_at, tone: 'warning' }]);
  });

  it('adds acknowledged and resolved in time order', () => {
    const events = alertTimeline({ ...base, acknowledged_at: '2026-10-01T11:00:00.000Z', resolved_at: '2026-10-01T12:00:00.000Z' });
    expect(events.map((e) => e.key)).toEqual(['raised', 'acknowledged', 'resolved']);
    expect(events.map((e) => e.tone)).toEqual(['warning', 'info', 'success']);
  });

  it('shows a missed response deadline at its place in time', () => {
    const events = alertTimeline({
      ...base,
      acknowledged_at: '2026-10-01T13:00:00.000Z',
      sla_breached: true,
      sla_deadline_at: '2026-10-01T12:00:00.000Z',
    });
    expect(events.map((e) => e.key)).toEqual(['raised', 'deadline', 'acknowledged']);
    expect(events[1]).toEqual({ key: 'deadline', label: 'Response deadline missed', at: '2026-10-01T12:00:00.000Z', tone: 'danger' });
  });

  it('leaves out the deadline when it was not missed or has no time', () => {
    expect(alertTimeline({ ...base, sla_breached: false, sla_deadline_at: '2026-10-01T12:00:00.000Z' }).map((e) => e.key)).toEqual(['raised']);
    expect(alertTimeline({ ...base, sla_breached: true, sla_deadline_at: null }).map((e) => e.key)).toEqual(['raised']);
  });

  it('sorts by time even when the input is out of order', () => {
    const events = alertTimeline({ ...base, acknowledged_at: '2026-10-01T09:00:00.000Z' });
    expect(events.map((e) => e.key)).toEqual(['acknowledged', 'raised']);
  });
});
