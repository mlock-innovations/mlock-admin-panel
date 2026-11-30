import { describe, expect, it } from 'vitest';
import {
  alertNextStep,
  alertTypeLabel,
  alertStatusLabel,
  alertStatusTone,
  isActiveAlertStatus,
  severityLabel,
  severityTone,
} from '../../features/alerts/lib/alert-display';

describe('severity', () => {
  it('uses plain labels', () => {
    expect(severityLabel('critical')).toBe('Critical');
    expect(severityLabel('high')).toBe('High');
    expect(severityLabel('medium')).toBe('Medium');
    expect(severityLabel('low')).toBe('Low');
  });

  it('maps severity to a tone', () => {
    expect(severityTone('critical')).toBe('danger');
    expect(severityTone('high')).toBe('warning');
    expect(severityTone('medium')).toBe('info');
    expect(severityTone('low')).toBe('neutral');
  });

  it('shows an unknown severity as it arrived, in a neutral tone', () => {
    expect(severityLabel('urgent')).toBe('urgent');
    expect(severityTone('urgent')).toBe('neutral');
  });
});

describe('status', () => {
  it('uses plain labels', () => {
    expect(alertStatusLabel('open')).toBe('Open');
    expect(alertStatusLabel('acknowledged')).toBe('Acknowledged');
    expect(alertStatusLabel('investigating')).toBe('Investigating');
    expect(alertStatusLabel('resolved')).toBe('Resolved');
  });

  it('maps status to a tone', () => {
    expect(alertStatusTone('open')).toBe('warning');
    expect(alertStatusTone('acknowledged')).toBe('info');
    expect(alertStatusTone('investigating')).toBe('info');
    expect(alertStatusTone('resolved')).toBe('success');
  });

  it('shows an unknown status as it arrived, in a neutral tone', () => {
    expect(alertStatusLabel('snoozed')).toBe('snoozed');
    expect(alertStatusTone('snoozed')).toBe('neutral');
  });

  it('treats open, acknowledged and investigating as active', () => {
    expect(isActiveAlertStatus('open')).toBe(true);
    expect(isActiveAlertStatus('acknowledged')).toBe(true);
    expect(isActiveAlertStatus('investigating')).toBe(true);
    expect(isActiveAlertStatus('resolved')).toBe(false);
    expect(isActiveAlertStatus('snoozed')).toBe(false);
  });
});

describe('alert type', () => {
  it('names the refund alerts in plain words', () => {
    expect(alertTypeLabel('REFUND_FAILED_AT_RAZORPAY')).toBe('Refund failed at Razorpay');
    expect(alertTypeLabel('REFUND_STATUS_CONFLICT')).toBe('Refund status conflict');
  });

  it('turns an unknown type into readable words', () => {
    expect(alertTypeLabel('STUCK_PAYMENT')).toBe('Stuck payment');
    expect(alertTypeLabel('locker_door_open')).toBe('Locker door open');
  });

  it('never returns an empty label', () => {
    expect(alertTypeLabel('')).toBe('Alert');
  });
});

describe('next step', () => {
  it('tells the admin what to do for a refund that failed at Razorpay', () => {
    const text = alertNextStep('REFUND_FAILED_AT_RAZORPAY');
    expect(text).toContain('Razorpay dashboard');
    expect(text).toContain('wallet');
  });

  it('warns that a conflict changed nothing automatically', () => {
    const text = alertNextStep('REFUND_STATUS_CONFLICT');
    expect(text).toContain('Nothing was changed');
    expect(text).toContain('Razorpay');
  });

  it('gives no advice for an alert type it does not know', () => {
    expect(alertNextStep('SOMETHING_NEW')).toBeNull();
  });
});
