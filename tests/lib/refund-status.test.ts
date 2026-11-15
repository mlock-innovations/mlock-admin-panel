import { describe, expect, it } from 'vitest';
import {
  REFUND_STATUS_VALUES,
  STALE_PENDING_HOURS,
  STATUS_FILTER_OPTIONS,
  isRefundStatus,
  isStalePending,
  refundStatusLabel,
  refundStatusTone,
} from '../../features/refunds/lib/refund-status';

const NOW = new Date('2026-10-19T12:00:00.000Z');

function hoursAgo(hours: number): string {
  return new Date(NOW.getTime() - hours * 60 * 60 * 1000).toISOString();
}

describe('refund status values', () => {
  it('match the three statuses the database allows, in order', () => {
    expect([...REFUND_STATUS_VALUES]).toEqual(['pending', 'processed', 'failed']);
  });

  it('recognises each real status', () => {
    for (const status of REFUND_STATUS_VALUES) {
      expect(isRefundStatus(status)).toBe(true);
    }
  });

  it('rejects the old wrong names, other casing and empty text', () => {
    for (const bad of ['completed', 'processing', 'PENDING', '', ' pending']) {
      expect(isRefundStatus(bad)).toBe(false);
    }
  });
});

describe('refundStatusLabel', () => {
  it('uses plain words an admin would say', () => {
    expect(refundStatusLabel('pending')).toBe('Pending');
    expect(refundStatusLabel('processed')).toBe('Processed');
    expect(refundStatusLabel('failed')).toBe('Failed');
  });

  it('shows an unknown status as it arrived instead of hiding it', () => {
    expect(refundStatusLabel('weird')).toBe('weird');
  });
});

describe('refundStatusTone', () => {
  it('maps each status to its meaning', () => {
    expect(refundStatusTone('pending')).toBe('warning');
    expect(refundStatusTone('processed')).toBe('success');
    expect(refundStatusTone('failed')).toBe('danger');
  });

  it('keeps an unknown status neutral', () => {
    expect(refundStatusTone('weird')).toBe('neutral');
  });
});

describe('STATUS_FILTER_OPTIONS', () => {
  it('starts with All, which means no status filter', () => {
    expect(STATUS_FILTER_OPTIONS[0]).toMatchObject({ value: '', label: 'All' });
  });

  it('then offers every real status in order, and nothing else', () => {
    expect(STATUS_FILTER_OPTIONS.slice(1).map((option) => option.value)).toEqual([...REFUND_STATUS_VALUES]);
  });

  it('labels each chip the same way the table does', () => {
    for (const option of STATUS_FILTER_OPTIONS.slice(1)) {
      expect(option.label).toBe(refundStatusLabel(option.value));
    }
  });
});

describe('isStalePending', () => {
  it('uses a 24 hour threshold by default', () => {
    expect(STALE_PENDING_HOURS).toBe(24);
  });

  it('is true for a pending refund waiting longer than the threshold', () => {
    expect(isStalePending({ status: 'pending', created_at: hoursAgo(25) }, NOW)).toBe(true);
  });

  it('is true at exactly the threshold', () => {
    expect(isStalePending({ status: 'pending', created_at: hoursAgo(24) }, NOW)).toBe(true);
  });

  it('is false for a recent pending refund', () => {
    expect(isStalePending({ status: 'pending', created_at: hoursAgo(23) }, NOW)).toBe(false);
  });

  it('is false for refunds that are not pending, however old', () => {
    expect(isStalePending({ status: 'processed', created_at: hoursAgo(500) }, NOW)).toBe(false);
    expect(isStalePending({ status: 'failed', created_at: hoursAgo(500) }, NOW)).toBe(false);
  });

  it('is false when the date cannot be read', () => {
    expect(isStalePending({ status: 'pending', created_at: 'not a date' }, NOW)).toBe(false);
  });

  it('accepts a custom threshold', () => {
    expect(isStalePending({ status: 'pending', created_at: hoursAgo(2) }, NOW, 1)).toBe(true);
    expect(isStalePending({ status: 'pending', created_at: hoursAgo(2) }, NOW, 3)).toBe(false);
  });
});
