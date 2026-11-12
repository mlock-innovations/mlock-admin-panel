import { describe, expect, it } from 'vitest';
import { buildRefundTimeline, type RefundTimelineInput } from '../../features/refunds/lib/refund-timeline';

const NOW = new Date('2026-10-19T12:00:00.000Z');

function hoursAgo(hours: number): string {
  return new Date(NOW.getTime() - hours * 60 * 60 * 1000).toISOString();
}

function refund(overrides: Partial<RefundTimelineInput> = {}): RefundTimelineInput {
  return {
    status: 'pending',
    created_at: hoursAgo(2),
    processed_at: null,
    updated_at: hoursAgo(2),
    initiated_by: 'admin',
    ...overrides,
  };
}

function keys(input: RefundTimelineInput): string[] {
  return buildRefundTimeline(input, NOW).map((event) => event.key);
}

describe('buildRefundTimeline', () => {
  it('starts every timeline with the request, dated by created_at', () => {
    const events = buildRefundTimeline(refund({ created_at: hoursAgo(5) }), NOW);
    expect(events[0]?.key).toBe('requested');
    expect(events[0]?.at).toBe(hoursAgo(5));
    expect(events[0]?.state).toBe('done');
  });

  it('names who requested it', () => {
    expect(buildRefundTimeline(refund({ initiated_by: 'user' }), NOW)[0]?.detail).toBe('Requested by the customer');
    expect(buildRefundTimeline(refund({ initiated_by: 'admin' }), NOW)[0]?.detail).toBe('Requested by an admin');
    expect(buildRefundTimeline(refund({ initiated_by: 'system' }), NOW)[0]?.detail).toBe('Requested by the system');
  });

  it('says nothing about the requester when it is missing or unknown', () => {
    expect(buildRefundTimeline(refund({ initiated_by: null }), NOW)[0]?.detail).toBeUndefined();
    expect(buildRefundTimeline(refund({ initiated_by: 'bot' }), NOW)[0]?.detail).toBeUndefined();
  });

  it('shows a recent pending refund as waiting for Razorpay, with no date yet', () => {
    const events = buildRefundTimeline(refund({ status: 'pending', created_at: hoursAgo(2) }), NOW);
    expect(events.map((event) => event.key)).toEqual(['requested', 'waiting']);
    expect(events[1]?.tone).toBe('warning');
    expect(events[1]?.at).toBeNull();
    expect(events[1]?.state).toBe('current');
  });

  it('warns when a pending refund has waited too long', () => {
    const waiting = buildRefundTimeline(refund({ status: 'pending', created_at: hoursAgo(30) }), NOW)[1];
    expect(waiting?.tone).toBe('danger');
    expect(waiting?.detail).toContain('30 hours');
    expect(waiting?.detail).toContain('Razorpay dashboard');
  });

  it('shows a processed refund as refunded, dated by processed_at', () => {
    const events = buildRefundTimeline(refund({ status: 'processed', processed_at: hoursAgo(1) }), NOW);
    expect(events.map((event) => event.key)).toEqual(['requested', 'processed']);
    expect(events[1]?.at).toBe(hoursAgo(1));
    expect(events[1]?.tone).toBe('success');
    expect(events[1]?.state).toBe('done');
  });

  it('falls back to the last update time when processed_at is missing', () => {
    const events = buildRefundTimeline(refund({ status: 'processed', processed_at: null, updated_at: hoursAgo(3) }), NOW);
    expect(events[1]?.at).toBe(hoursAgo(3));
  });

  it('shows a failed refund as failed, dated by the last update', () => {
    const events = buildRefundTimeline(refund({ status: 'failed', updated_at: hoursAgo(4) }), NOW);
    expect(events.map((event) => event.key)).toEqual(['requested', 'failed']);
    expect(events[1]?.at).toBe(hoursAgo(4));
    expect(events[1]?.tone).toBe('danger');
    expect(events[1]?.state).toBe('current');
  });

  it('shows only the request for a status it does not know', () => {
    expect(keys(refund({ status: 'weird' }))).toEqual(['requested']);
  });
});
