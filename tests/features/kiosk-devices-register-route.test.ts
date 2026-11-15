import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

// The panel route that registers a kiosk screen. The cookie store and the backend are replaced by fakes,
// so each test decides who is signed in and what the backend answers. The credential below is made up.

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

import { POST as registerKiosk } from '@/app/api/admin/kiosk-devices/route';

const SECRET = 'test-forward-secret-0123456789abcdef';
const KIOSK_ID = '0b3f6f7e-2d52-4b1a-9c1e-6c1d7a5a8e11';
const CREDENTIAL = `Kiosk ${KIOSK_ID}.${'A'.repeat(43)}`;
const DEVICE = { id: KIOSK_ID, stationId: 's1', name: 'Gate screen', status: 'active', createdAt: '2026-11-01T00:00:00.000Z' };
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
  return new NextRequest('http://localhost/api/admin/kiosk-devices', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
  });
}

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

describe('POST /api/admin/kiosk-devices', () => {
  it('sends the station and name to the backend with the admin session, and passes the answer on', async () => {
    backendAnswers(201, { success: true, data: { device: DEVICE, credential: CREDENTIAL } });

    const res = await registerKiosk(postJson({ station_id: 's1', name: 'Gate screen' }));

    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ device: DEVICE, credential: CREDENTIAL });
    expect(sentUrl().endsWith('/admin-panel/kiosks')).toBe(true);
    expect(sent().method).toBe('POST');
    expect(headerOf(sent(), 'authorization')).toBe('Bearer session-token');
    expect(JSON.parse(String(sent().body))).toEqual({ station_id: 's1', name: 'Gate screen' });
  });

  it('sends only the station and the name, whatever else the page adds', async () => {
    backendAnswers(201, { success: true, data: { device: DEVICE, credential: CREDENTIAL } });

    await registerKiosk(postJson({ station_id: 's1', name: 'Gate screen', status: 'active', id: 'x', secretHash: 'y' }));

    expect(JSON.parse(String(sent().body))).toEqual({ station_id: 's1', name: 'Gate screen' });
  });

  it('refuses a body that is not valid JSON, without asking the backend', async () => {
    const req = new NextRequest('http://localhost/api/admin/kiosk-devices', {
      method: 'POST',
      body: 'not json',
      headers: { 'Content-Type': 'application/json' },
    });

    const res = await registerKiosk(req);

    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'A station and a name are required.' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refuses a station or name that is missing or not text, without asking the backend', async () => {
    for (const body of [{}, { station_id: 's1' }, { name: 'Gate screen' }, { station_id: 5, name: 'Gate screen' }, { station_id: 's1', name: ['x'] }, null, 'text']) {
      const res = await registerKiosk(postJson(body));
      expect(res.status).toBe(400);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('answers 401 and never calls the backend when nobody is signed in', async () => {
    state.cookies = {};

    const res = await registerKiosk(postJson({ station_id: 's1', name: 'Gate screen' }));

    expect(res.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('passes the backend refusal on with its message and status', async () => {
    backendAnswers(400, { message: 'A station and a name of 2 to 100 characters are required' });

    const res = await registerKiosk(postJson({ station_id: 's1', name: 'x' }));

    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'A station and a name of 2 to 100 characters are required' });
  });

  it('tells the browser never to keep the answer, because it holds the credential', async () => {
    backendAnswers(201, { success: true, data: { device: DEVICE, credential: CREDENTIAL } });

    const res = await registerKiosk(postJson({ station_id: 's1', name: 'Gate screen' }));

    expect(res.headers.get('Cache-Control')).toBe('no-store');
  });

  it('answers 502 with a clear message when the backend cannot be reached', async () => {
    fetchMock.mockRejectedValue(new Error('connection refused'));

    const res = await registerKiosk(postJson({ station_id: 's1', name: 'Gate screen' }));

    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ error: 'The server could not be reached. Please try again.' });
  });
});
