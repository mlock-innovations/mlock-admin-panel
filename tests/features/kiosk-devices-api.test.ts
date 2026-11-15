import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchKioskDevices } from '@/features/kiosk/api/kiosk.api';

// How the panel asks the server which kiosks have restarted. The browser's fetch is replaced by a fake,
// so each test decides what the server answers.

const UNREADABLE = 'The server sent a kiosk list the panel could not read. Reload the page and try again.';

const FROM_SERVER = {
  id: 'd1',
  stationId: 's1',
  stationName: 'Indore Central',
  name: 'Kiosk 1',
  status: 'active',
  appVersion: '0.1.0',
  lastSeenAt: '2026-10-31T04:30:00.000Z',
  reportedRestartNumber: 4,
  createdAt: '2026-10-01T00:00:00.000Z',
  revokedAt: null,
  restartState: 'restarted',
};

const SUMMARY = { total: 1, restarted: 1, waiting: 0, notReporting: 0 };
const GOOD_ANSWER = { devices: [FROM_SERVER], restartNumber: 4, restartSummary: SUMMARY };

const fetchFake = vi.fn<(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>>();
const windowFake = { location: { href: '' } };

function reply(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

beforeEach(() => {
  fetchFake.mockReset();
  windowFake.location.href = '';
  vi.stubGlobal('fetch', fetchFake);
  vi.stubGlobal('window', windowFake);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('asking the server which kiosks have restarted', () => {
  it('calls the kiosk list route and never uses a saved copy', async () => {
    fetchFake.mockResolvedValue(reply(200, GOOD_ANSWER));

    await fetchKioskDevices();

    expect(fetchFake).toHaveBeenCalledTimes(1);
    const call = fetchFake.mock.calls[0];
    expect(call?.[0]).toBe('/api/admin/kiosk-devices');
    expect(call?.[1]?.cache).toBe('no-store');
  });

  it('passes on a good answer, keeping only what the screen needs from each kiosk', async () => {
    fetchFake.mockResolvedValue(reply(200, GOOD_ANSWER));

    expect(await fetchKioskDevices()).toEqual({
      kind: 'ok',
      devices: [
        { id: 'd1', name: 'Kiosk 1', stationName: 'Indore Central', status: 'active', appVersion: '0.1.0', lastSeenAt: '2026-10-31T04:30:00.000Z', restartState: 'restarted' },
      ],
      restartNumber: 4,
      summary: SUMMARY,
    });
  });

  it('keeps a kiosk that was never seen and one that was revoked', async () => {
    const neverSeen = { ...FROM_SERVER, id: 'd2', appVersion: null, lastSeenAt: null, reportedRestartNumber: null, restartState: 'not_reporting' };
    const revoked = { ...FROM_SERVER, id: 'd3', status: 'revoked', revokedAt: '2026-10-20T00:00:00.000Z', restartState: null };
    fetchFake.mockResolvedValue(reply(200, { devices: [neverSeen, revoked], restartNumber: 0, restartSummary: { total: 1, restarted: 0, waiting: 0, notReporting: 1 } }));

    const result = await fetchKioskDevices();

    expect(result).toEqual({
      kind: 'ok',
      devices: [
        { id: 'd2', name: 'Kiosk 1', stationName: 'Indore Central', status: 'active', appVersion: null, lastSeenAt: null, restartState: 'not_reporting' },
        { id: 'd3', name: 'Kiosk 1', stationName: 'Indore Central', status: 'revoked', appVersion: '0.1.0', lastSeenAt: '2026-10-31T04:30:00.000Z', restartState: null },
      ],
      restartNumber: 0,
      summary: { total: 1, restarted: 0, waiting: 0, notReporting: 1 },
    });
  });

  it('says there is no access when the server refuses with 403, instead of failing', async () => {
    fetchFake.mockResolvedValue(reply(403, { error: 'Forbidden' }));

    expect(await fetchKioskDevices()).toEqual({ kind: 'no-access' });
  });

  it('sends the admin to the login page when the session has ended', async () => {
    fetchFake.mockResolvedValue(reply(401, { error: 'Unauthenticated' }));

    const result = await fetchKioskDevices();

    expect(windowFake.location.href).toBe('/login');
    expect(result.kind).toBe('failed');
  });

  it("shows the server's own error text", async () => {
    fetchFake.mockResolvedValue(reply(500, { error: 'Backend down' }));

    expect(await fetchKioskDevices()).toEqual({ kind: 'failed', message: 'Backend down' });
  });

  it('falls back to the status code when the error cannot be read', async () => {
    fetchFake.mockResolvedValue(new Response('<html>Bad gateway</html>', { status: 502 }));

    expect(await fetchKioskDevices()).toEqual({ kind: 'failed', message: 'Request failed: 502' });
  });

  it('says so when the server cannot be reached', async () => {
    fetchFake.mockRejectedValue(new TypeError('network down'));

    expect(await fetchKioskDevices()).toEqual({ kind: 'failed', message: 'Could not reach the server. Check your connection.' });
  });

  it('does not trust an answer that is not what was promised', async () => {
    const bad: unknown[] = [
      null,
      {},
      { ...GOOD_ANSWER, devices: 'none' },
      { ...GOOD_ANSWER, devices: [{ ...FROM_SERVER, id: undefined }] },
      { ...GOOD_ANSWER, devices: [{ ...FROM_SERVER, name: 7 }] },
      { ...GOOD_ANSWER, devices: [{ ...FROM_SERVER, status: 'gone' }] },
      { ...GOOD_ANSWER, devices: [{ ...FROM_SERVER, restartState: 'sleeping' }] },
      { ...GOOD_ANSWER, devices: [{ ...FROM_SERVER, lastSeenAt: 12345 }] },
      { ...GOOD_ANSWER, restartNumber: '4' },
      { ...GOOD_ANSWER, restartNumber: -1 },
      { ...GOOD_ANSWER, restartNumber: 1.5 },
      { devices: [FROM_SERVER], restartNumber: 4 },
      { ...GOOD_ANSWER, restartSummary: { ...SUMMARY, notReporting: '0' } },
      { ...GOOD_ANSWER, restartSummary: { total: 1, restarted: 1, waiting: 0 } },
    ];

    for (const body of bad) {
      fetchFake.mockResolvedValue(reply(200, body));

      expect(await fetchKioskDevices()).toEqual({ kind: 'failed', message: UNREADABLE });
    }
  });
});

describe('the version each kiosk reports', () => {
  it('keeps the version a kiosk reports', async () => {
    fetchFake.mockResolvedValue(reply(200, { ...GOOD_ANSWER, devices: [{ ...FROM_SERVER, appVersion: '1.2.3-beta.1' }] }));

    const result = await fetchKioskDevices();

    expect(result.kind).toBe('ok');
    expect(result.kind === 'ok' ? result.devices[0]?.appVersion : 'not ok').toBe('1.2.3-beta.1');
  });

  it('treats a missing, empty or unreadable version as not reported, and still lists the kiosk', async () => {
    const withoutVersion = Object.fromEntries(Object.entries(FROM_SERVER).filter(([key]) => key !== 'appVersion'));
    const odd: unknown[] = [withoutVersion, { ...FROM_SERVER, appVersion: '' }, { ...FROM_SERVER, appVersion: 7 }, { ...FROM_SERVER, appVersion: {} }];

    for (const device of odd) {
      fetchFake.mockResolvedValue(reply(200, { ...GOOD_ANSWER, devices: [device] }));

      const result = await fetchKioskDevices();

      expect(result.kind).toBe('ok');
      expect(result.kind === 'ok' ? result.devices[0]?.appVersion : 'not ok').toBeNull();
    }
  });
});
