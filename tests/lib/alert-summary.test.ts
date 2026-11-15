import { describe, expect, it } from 'vitest';
import { alertBadge, parseAlertSummary } from '../../features/alerts/lib/alert-summary';

describe('parseAlertSummary', () => {
  it('turns the backend text counts into numbers', () => {
    const summary = parseAlertSummary({
      total_open: '5',
      critical_open: '1',
      high_open: '2',
      medium_open: '1',
      low_open: '1',
      payment_alerts: '0',
      refund_alerts: '3',
      hardware_alerts: '1',
      booking_alerts: '1',
      sla_breached: '1',
      last_24h: '4',
      resolved_24h: '2',
    });
    expect(summary).toEqual({
      totalOpen: 5,
      criticalOpen: 1,
      highOpen: 2,
      mediumOpen: 1,
      lowOpen: 1,
      paymentAlerts: 0,
      refundAlerts: 3,
      hardwareAlerts: 1,
      bookingAlerts: 1,
      slaBreached: 1,
      last24h: 4,
      resolved24h: 2,
    });
  });

  it('accepts real numbers too', () => {
    expect(parseAlertSummary({ total_open: 7 }).totalOpen).toBe(7);
  });

  it('never produces NaN: missing, negative or odd values become 0', () => {
    const summary = parseAlertSummary({ total_open: 'abc', critical_open: '-2', high_open: null, medium_open: '1.5' });
    expect(summary.totalOpen).toBe(0);
    expect(summary.criticalOpen).toBe(0);
    expect(summary.highOpen).toBe(0);
    expect(summary.mediumOpen).toBe(0);
    expect(summary.lowOpen).toBe(0);
  });

  it('gives all zeros for something that is not an object', () => {
    expect(parseAlertSummary(null).totalOpen).toBe(0);
    expect(parseAlertSummary('x').refundAlerts).toBe(0);
    expect(parseAlertSummary(undefined).slaBreached).toBe(0);
  });
});

describe('alertBadge', () => {
  const base = parseAlertSummary({});

  it('is hidden when nothing is open', () => {
    expect(alertBadge(base)).toBeNull();
  });

  it('is red when any open alert is critical', () => {
    expect(alertBadge({ ...base, totalOpen: 4, criticalOpen: 1 })).toEqual({ count: 4, tone: 'danger' });
  });

  it('is amber when open alerts are not critical', () => {
    expect(alertBadge({ ...base, totalOpen: 2, highOpen: 2 })).toEqual({ count: 2, tone: 'warning' });
  });
});
