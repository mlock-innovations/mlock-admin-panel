import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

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

import { POST as login } from '../../app/api/auth/login/route';
import { POST as verify } from '../../app/api/auth/mfa/verify/route';
import { POST as logout } from '../../app/api/auth/logout/route';
import { forwardToBackend } from '../../lib/admin-proxy';

const SECRET = 'test-forward-secret-0123456789abcdef';
const fetchMock = vi.fn();

type SentInit = { headers: Record<string, string> };

function sentHeaders(callIndex = 0): Record<string, string> {
  return (fetchMock.mock.calls[callIndex]?.[1] as SentInit).headers;
}

function jsonRequest(url: string, body: unknown): NextRequest {
  return new NextRequest(url, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } });
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('PANEL_FORWARD_SECRET', SECRET);
  state.cookies = {};
  state.headers = { 'cf-connecting-ip': '198.51.100.9', 'user-agent': 'Chrome/130' };
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

function expectForwarded(h: Record<string, string>): void {
  expect(h['x-mlock-forward-secret']).toBe(SECRET);
  expect(h['x-mlock-client-ip']).toBe('198.51.100.9');
  expect(h['x-mlock-client-ua']).toBe('Chrome/130');
}

describe('visitor address and browser reach the backend', () => {
  it('on sign-in', async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ data: { enrolled: true, preAuthToken: 'pre' } }) });
    await login(jsonRequest('http://localhost/api/auth/login', { email: 'a@b.co', password: 'pw' }));
    expectForwarded(sentHeaders());
  });

  it('on the authenticator code step', async () => {
    state.cookies['mlock_admin_mfa_pending'] = 'pre-token';
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ data: { token: 'session' } }) });
    await verify(jsonRequest('http://localhost/api/auth/mfa/verify', { code: '123456' }));
    expectForwarded(sentHeaders());
    expect(sentHeaders()['Authorization']).toBe('Bearer pre-token');
  });

  it('on sign-out', async () => {
    state.cookies['mlock_admin_token'] = 'session-token';
    fetchMock.mockResolvedValue({ ok: true });
    await logout();
    expectForwarded(sentHeaders());
    expect(sentHeaders()['Authorization']).toBe('Bearer session-token');
  });

  it('through the shared forwarding helper', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, text: async () => JSON.stringify({ data: { ok: true } }) });
    await forwardToBackend('/admin-panel/auth/anything', { method: 'POST', body: {}, authenticated: false });
    expectForwarded(sentHeaders());
  });
});
