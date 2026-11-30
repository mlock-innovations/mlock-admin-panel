import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

// The panel route that revokes a kiosk screen. The cookie store and the backend are replaced by fakes.

const state = vi.hoisted(() => ({
  cookies: {} as Record<string, string>,
  headers: {} as Record<string, string>,
}));

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (state.cookies[name] ? { name, value: state.cookies[name] } : undefined),
  }),
  headers: async () => ({ get: (name: string) => state.headers[name.toLowerCase()] ?? null }),
}));

import { POST as revokeKiosk } from '@/app/api/admin/kiosk-devices/[kioskId]/revoke/route';

const SECRET = 'test-forward-secret-0123456789abcdef';
const KIOSK_ID = '0b3f6f7e-2d52-4b1a-9c1e-6c1d7a5a8e11';
const fetchMock = vi.fn();

interface SentInit {
  method: string;
  body?: string;
  headers: Record<string, string>;
}

function sent(): SentInit {
  return fetchMock.mock.calls[0]?.[1] as SentInit;
}

function sentUrl(): string {
  return String(fetchMock.mock.calls[0]?.[0]);
}

function headerOf(init: SentInit, name: string): string | undefined {
  const key = Object.keys(init.headers).find((candidate) => candidate.toLowerCase() === name.toLowerCase());
  return key === undefined ? undefined : init.headers[key];
}

function backendAnswers(status: number, body: unknown): void {
  fetchMock.mockResolvedValue({ ok: status < 400, status, text: async () => JSON.stringify(body) });
}

function postJson(body: unknown): NextRequest {
  return new NextRequest('http://localhost/api/admin/kiosk-devices/x/revoke', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
  });
}

const withId = (id: string) => ({ params: Promise.resolve({ kioskId: id }) });

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('PANEL_FORWARD_SECRET', SECRET);
  state.cookies = { mlock_admin_token: 'session-token' };
  state.headers = { 'cf-connecting-ip': '198.51.100.9', 'user-agent': 'Chrome/130' };
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('POST /api/admin/kiosk-devices/[kioskId]/revoke', () => {
  it('sends the reason to the revoke address of that screen with the admin session, and passes the answer on', async () => {
    backendAnswers(200, { success: true, data: { id: KIOSK_ID, status: 'revoked' } });

    const res = await revokeKiosk(postJson({ reason: 'Station was dismantled' }), withId(KIOSK_ID));

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ id: KIOSK_ID, status: 'revoked' });
    expect(sentUrl().endsWith(`/admin-panel/kiosks/${KIOSK_ID}/revoke`)).toBe(true);
    expect(sent().method).toBe('POST');
    expect(headerOf(sent(), 'authorization')).toBe('Bearer session-token');
    expect(JSON.parse(String(sent().body))).toEqual({ reason: 'Station was dismantled' });
  });

  it('sends only the reason, whatever else the page adds', async () => {
    backendAnswers(200, { success: true, data: { id: KIOSK_ID, status: 'revoked' } });

    await revokeKiosk(postJson({ reason: 'Station was dismantled', status: 'active', adminId: 'x' }), withId(KIOSK_ID));

    expect(JSON.parse(String(sent().body))).toEqual({ reason: 'Station was dismantled' });
  });

  it('refuses an id that is not a real UUID, without asking the backend', async () => {
    for (const id of ['abc', '../x', '../../admin-panel/roles', `${KIOSK_ID}/../..`, '', `${KIOSK_ID}?x=1`]) {
      const res = await revokeKiosk(postJson({ reason: 'Station was dismantled' }), withId(id));
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ error: 'Invalid kiosk id' });
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refuses a reason that is missing or not text, without asking the backend', async () => {
    for (const body of [{}, { reason: 5 }, { reason: ['x'] }, null, 'text']) {
      const res = await revokeKiosk(postJson(body), withId(KIOSK_ID));
      expect(res.status).toBe(400);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refuses a body that is not valid JSON, without asking the backend', async () => {
    const req = new NextRequest('http://localhost/api/admin/kiosk-devices/x/revoke', {
      method: 'POST',
      body: 'not json',
      headers: { 'Content-Type': 'application/json' },
    });

    const res = await revokeKiosk(req, withId(KIOSK_ID));

    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('answers 401 and never calls the backend when nobody is signed in', async () => {
    state.cookies = {};

    const res = await revokeKiosk(postJson({ reason: 'Station was dismantled' }), withId(KIOSK_ID));

    expect(res.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('passes the backend refusal on with its message and status', async () => {
    backendAnswers(409, { message: 'Kiosk is already revoked' });

    const res = await revokeKiosk(postJson({ reason: 'Station was dismantled' }), withId(KIOSK_ID));

    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: 'Kiosk is already revoked' });
  });
});
