import { afterEach, describe, expect, it, vi } from 'vitest';
import { syncPaymentRefunds } from '../../features/payments/api/refund-sync.api';

const GOOD_BODY = { razorpayRefundCount: 1, recorded: 1, repaired: 0, unchanged: 0, ourOwnSkipped: 0, conflicts: 0, problems: 0, note: 'Recorded.' };

function respond(status: number, body: unknown): ReturnType<typeof vi.fn> {
  const fetchMock = vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('syncPaymentRefunds', () => {
  it('posts to the panel proxy for that payment and returns the parsed result', async () => {
    const fetchMock = respond(200, GOOD_BODY);
    const result = await syncPaymentRefunds('pay-1');
    expect(fetchMock).toHaveBeenCalledWith('/api/admin/payments/pay-1/sync-refunds', { method: 'POST' });
    expect(result).toEqual(GOOD_BODY);
  });

  it('encodes the payment id so it cannot change the path', async () => {
    const fetchMock = respond(200, GOOD_BODY);
    await syncPaymentRefunds('a/b');
    expect(fetchMock).toHaveBeenCalledWith('/api/admin/payments/a%2Fb/sync-refunds', { method: 'POST' });
  });

  it('shows the server\u2019s own error text when the sync fails', async () => {
    respond(502, { error: 'Could not read this payment\u2019s refunds from Razorpay: network down. Nothing was changed.' });
    await expect(syncPaymentRefunds('pay-1')).rejects.toThrow('Nothing was changed');
  });

  it('falls back to the status code when the server sends no error text', async () => {
    respond(500, {});
    await expect(syncPaymentRefunds('pay-1')).rejects.toThrow('Request failed: 500');
  });

  it('refuses an answer that is not a sync result', async () => {
    respond(200, { hello: 'world' });
    await expect(syncPaymentRefunds('pay-1')).rejects.toThrow('Unexpected answer from the server');
  });
});
