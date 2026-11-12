import { describe, expect, it } from 'vitest';
import {
  ALERT_CATEGORY_FILTER_OPTIONS,
  ALERT_SEVERITY_FILTER_OPTIONS,
  ALERT_STATUS_FILTER_OPTIONS,
  RESOLVE_NOTE_MIN_LENGTH,
  alertAmountPaise,
  canAcknowledgeAlert,
  canResolveAlert,
  notifiedLabel,
  resolveNoteError,
} from '../../features/alerts/lib/alert-actions';

describe('alertAmountPaise', () => {
  it('accepts whole numbers and numeric text', () => {
    expect(alertAmountPaise(300)).toBe(300);
    expect(alertAmountPaise('300')).toBe(300);
    expect(alertAmountPaise(0)).toBe(0);
  });

  it('gives null when there is no usable amount', () => {
    expect(alertAmountPaise(null)).toBeNull();
    expect(alertAmountPaise('abc')).toBeNull();
    expect(alertAmountPaise('-5')).toBeNull();
    expect(alertAmountPaise(1.5)).toBeNull();
    expect(alertAmountPaise('')).toBeNull();
  });
});

describe('notifiedLabel', () => {
  it('says whether the customer was told', () => {
    expect(notifiedLabel(true)).toBe('Customer notified');
    expect(notifiedLabel(false)).toBe('Customer not notified');
    expect(notifiedLabel(null)).toBe('Customer not notified');
  });
});

describe('what an admin may do', () => {
  it('only an open alert can be acknowledged', () => {
    expect(canAcknowledgeAlert('open')).toBe(true);
    expect(canAcknowledgeAlert('acknowledged')).toBe(false);
    expect(canAcknowledgeAlert('investigating')).toBe(false);
    expect(canAcknowledgeAlert('resolved')).toBe(false);
  });

  it('any active alert can be resolved, a resolved one cannot', () => {
    expect(canResolveAlert('open')).toBe(true);
    expect(canResolveAlert('acknowledged')).toBe(true);
    expect(canResolveAlert('investigating')).toBe(true);
    expect(canResolveAlert('resolved')).toBe(false);
    expect(canResolveAlert('snoozed')).toBe(false);
  });
});

describe('resolveNoteError', () => {
  it('matches the backend minimum of 10 characters', () => {
    expect(RESOLVE_NOTE_MIN_LENGTH).toBe(10);
  });

  it('asks for more when the note is too short, ignoring spaces around it', () => {
    expect(resolveNoteError('')).toContain('10');
    expect(resolveNoteError('   short   ')).toContain('10');
    expect(resolveNoteError('123456789')).toContain('10');
  });

  it('accepts a long enough note', () => {
    expect(resolveNoteError('1234567890')).toBeNull();
    expect(resolveNoteError('Refunded to wallet after checking Razorpay.')).toBeNull();
  });
});

describe('filter options', () => {
  it('start with an All choice that has an empty value', () => {
    expect(ALERT_STATUS_FILTER_OPTIONS[0]).toEqual({ value: '', label: 'All' });
    expect(ALERT_SEVERITY_FILTER_OPTIONS[0]).toEqual({ value: '', label: 'All' });
    expect(ALERT_CATEGORY_FILTER_OPTIONS[0]).toEqual({ value: '', label: 'All' });
  });

  it('list the statuses, severities and categories the backend counts', () => {
    expect(ALERT_STATUS_FILTER_OPTIONS.map((o) => o.value)).toEqual(['', 'open', 'acknowledged', 'investigating', 'resolved']);
    expect(ALERT_SEVERITY_FILTER_OPTIONS.map((o) => o.value)).toEqual(['', 'critical', 'high', 'medium', 'low']);
    expect(ALERT_CATEGORY_FILTER_OPTIONS.map((o) => o.value)).toEqual(['', 'payment', 'refund', 'hardware', 'booking']);
  });

  it('carry the same colours as the labels', () => {
    expect(ALERT_SEVERITY_FILTER_OPTIONS.find((o) => o.value === 'critical')?.tone).toBe('danger');
    expect(ALERT_STATUS_FILTER_OPTIONS.find((o) => o.value === 'resolved')?.tone).toBe('success');
  });
});
