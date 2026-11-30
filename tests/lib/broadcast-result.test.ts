import { describe, expect, it } from 'vitest';
import {
  describeBroadcastResult,
  parsePreviewResponse,
  parseSendResponse,
  type BroadcastResult,
} from '../../features/notifications/lib/broadcast-result';

describe('parsePreviewResponse', () => {
  it('reads the recipient count from the proxy reply', () => {
    expect(parsePreviewResponse({ data: { recipients: 412 } })).toBe(412);
    expect(parsePreviewResponse({ data: { recipients: 0 } })).toBe(0);
  });

  it('returns null for anything that is not a usable count', () => {
    const bad: unknown[] = [null, undefined, 5, 'x', [], {}, { data: null }, { data: {} }, { data: { recipients: -1 } }, { data: { recipients: 1.5 } }, { data: { recipients: '3' } }];
    for (const body of bad) expect(parsePreviewResponse(body)).toBeNull();
  });
});

describe('parseSendResponse', () => {
  it('reads a complete result', () => {
    const body = { data: { channel: 'push', audience: 'all', recipients: 10, attempted: 8, failed: 2 } };
    expect(parseSendResponse(body)).toEqual({ channel: 'push', audience: 'all', recipients: 10, attempted: 8, failed: 2 });
  });

  it('returns null when a field is missing, of the wrong kind or out of range', () => {
    const good = { channel: 'email', audience: 'specific', recipients: 3, attempted: 3, failed: 0 };
    const bad: unknown[] = [
      null,
      {},
      { data: {} },
      { data: { ...good, channel: 'sms' } },
      { data: { ...good, audience: 'everyone' } },
      { data: { ...good, recipients: undefined } },
      { data: { ...good, attempted: -1 } },
      { data: { ...good, failed: 0.5 } },
      { data: { ...good, failed: '0' } },
    ];
    for (const body of bad) expect(parseSendResponse(body)).toBeNull();
    expect(parseSendResponse({ data: good })).not.toBeNull();
  });
});

function result(overrides: Partial<BroadcastResult>): BroadcastResult {
  return { channel: 'push', audience: 'all', recipients: 412, attempted: 412, failed: 0, ...overrides };
}

describe('describeBroadcastResult', () => {
  it('reports a clean push as sent, without claiming delivery', () => {
    const summary = describeBroadcastResult(result({}));
    expect(summary.tone).toBe('success');
    expect(summary.headline).toBe('Sent to 412 devices');
    expect(summary.detail).toBe('Handed to the push service. This is not proof that every phone received it.');
    expect(summary.stats).toEqual([
      { label: 'Found', value: '412' },
      { label: 'Sent', value: '412' },
      { label: 'Failed', value: '0' },
    ]);
  });

  it('reports a clean email in the singular and says it is not proof of delivery', () => {
    const summary = describeBroadcastResult(result({ channel: 'email', recipients: 1, attempted: 1 }));
    expect(summary.tone).toBe('success');
    expect(summary.headline).toBe('Sent to 1 email address');
    expect(summary.detail).toBe('Handed to the email service. This is not proof that every inbox received it.');
  });

  it('warns about a partly sent broadcast and that sending again would repeat it', () => {
    const summary = describeBroadcastResult(result({ recipients: 1500, attempted: 1000, failed: 500 }));
    expect(summary.tone).toBe('warning');
    expect(summary.headline).toBe('Partly sent');
    expect(summary.detail).toContain('1,000 sent and 500 failed');
    expect(summary.detail).toContain('Sending again would reach everyone a second time');
    expect(summary.stats[0]).toEqual({ label: 'Found', value: '1,500' });
  });

  it('reports that nothing was sent when every attempt failed', () => {
    const summary = describeBroadcastResult(result({ recipients: 25, attempted: 0, failed: 25 }));
    expect(summary.tone).toBe('danger');
    expect(summary.headline).toBe('Nothing was sent');
    expect(summary.detail).toContain('All 25 devices failed');
    expect(summary.detail).toContain('safe to try again');
  });

  it('says so when the audience had nobody to send to', () => {
    const push = describeBroadcastResult(result({ recipients: 0, attempted: 0, failed: 0 }));
    expect(push.tone).toBe('neutral');
    expect(push.headline).toBe('Nobody to send to');
    expect(push.detail).toBe('No devices were found for this audience.');
    const email = describeBroadcastResult(result({ channel: 'email', recipients: 0, attempted: 0, failed: 0 }));
    expect(email.detail).toBe('No email addresses were found for this audience.');
  });
});

describe('parseSendResponse: station audience', () => {
  it('accepts a result for the station audience', () => {
    const body = { data: { channel: 'push', audience: 'station_bookings', recipients: 3, attempted: 3, failed: 0 } };
    expect(parseSendResponse(body)).toEqual({ channel: 'push', audience: 'station_bookings', recipients: 3, attempted: 3, failed: 0 });
  });
});
