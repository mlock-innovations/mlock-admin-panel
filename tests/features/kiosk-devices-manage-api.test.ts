import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { registerKioskDevice, revokeKioskDevice } from '@/features/kiosk/api/kiosk.api';

// How the panel registers and revokes a kiosk screen. The browser's fetch is replaced by a fake,
// so each test decides what the server answers. The credential below is made up.

const KIOSK_ID = '0b3f6f7e-2d52-4b1a-9c1e-6c1d7a5a8e11';
const CREDENTIAL = `Kiosk ${KIOSK_ID}.${'A'.repeat(43)}`;
const UNREADABLE_REGISTER =
  'The server did not send the new screen credential. The screen may still have been registered: check the list, revoke it if it appears, and register it again.';

const DEVICE_FROM_SERVER = { id: KIOSK_ID, stationId: 's1', name: 'Gate screen', status: 'active', createdAt: '2026-11-01T00:00:00.000Z' };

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

describe('registerKioskDevice', () => {
  it('posts the station and name, and gives back the id, the name and the credential', async () => {
    fetchFake.mockResolvedValue(reply(201, { device: DEVICE_FROM_SERVER, credential: CREDENTIAL }));

    const result = await registerKioskDevice('s1', 'Gate screen');

    expect(result).toEqual({ id: KIOSK_ID, name: 'Gate screen', credential: CREDENTIAL });
    const [url, init] = fetchFake.mock.calls[0] ?? [];
    expect(url).toBe('/api/admin/kiosk-devices');
    expect(init?.method).toBe('POST');
    expect(init?.headers).toEqual({ 'Content-Type': 'application/json' });
    expect(JSON.parse(String(init?.body))).toEqual({ station_id: 's1', name: 'Gate screen' });
  });

  it('shows the message the server sent when it refuses', async () => {
    fetchFake.mockResolvedValue(reply(400, { error: 'A station and a name of 2 to 100 characters are required' }));

    await expect(registerKioskDevice('s1', 'x')).rejects.toThrow('A station and a name of 2 to 100 characters are required');
  });

  it('says what to do when the answer has no credential', async () => {
    fetchFake.mockResolvedValue(reply(201, { device: DEVICE_FROM_SERVER }));

    await expect(registerKioskDevice('s1', 'Gate screen')).rejects.toThrow(UNREADABLE_REGISTER);
  });

  it('says what to do when the credential is not in the expected form', async () => {
    fetchFake.mockResolvedValue(reply(201, { device: DEVICE_FROM_SERVER, credential: 'garbage' }));

    await expect(registerKioskDevice('s1', 'Gate screen')).rejects.toThrow(UNREADABLE_REGISTER);
  });

  it('says what to do when the answer cannot be read at all', async () => {
    fetchFake.mockResolvedValue(new Response('not json', { status: 201 }));

    await expect(registerKioskDevice('s1', 'Gate screen')).rejects.toThrow(UNREADABLE_REGISTER);
  });

  it('sends the admin to the sign-in page when the session has ended', async () => {
    fetchFake.mockResolvedValue(reply(401, { error: 'Unauthenticated' }));

    await expect(registerKioskDevice('s1', 'Gate screen')).rejects.toThrow('Unauthenticated');
    expect(windowFake.location.href).toBe('/login');
  });
});

describe('revokeKioskDevice', () => {
  it('posts the reason to the revoke address of that screen', async () => {
    fetchFake.mockResolvedValue(reply(200, { id: KIOSK_ID, status: 'revoked' }));

    await revokeKioskDevice(KIOSK_ID, 'Station was dismantled');

    const [url, init] = fetchFake.mock.calls[0] ?? [];
    expect(url).toBe(`/api/admin/kiosk-devices/${KIOSK_ID}/revoke`);
    expect(init?.method).toBe('POST');
    expect(init?.headers).toEqual({ 'Content-Type': 'application/json' });
    expect(JSON.parse(String(init?.body))).toEqual({ reason: 'Station was dismantled' });
  });

  it('shows the message the server sent when the screen is already revoked', async () => {
    fetchFake.mockResolvedValue(reply(409, { error: 'Kiosk is already revoked' }));

    await expect(revokeKioskDevice(KIOSK_ID, 'Station was dismantled')).rejects.toThrow('Kiosk is already revoked');
  });

  it('encodes the screen id so it can never change the address', async () => {
    fetchFake.mockResolvedValue(reply(200, { id: 'a/b', status: 'revoked' }));

    await revokeKioskDevice('a/b', 'Station was dismantled');

    const [url] = fetchFake.mock.calls[0] ?? [];
    expect(url).toBe('/api/admin/kiosk-devices/a%2Fb/revoke');
  });
});
