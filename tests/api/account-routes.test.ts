import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const state = vi.hoisted(() => ({ cookie: undefined as string | undefined }));

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (name === 'mlock_admin_token' && state.cookie ? { name, value: state.cookie } : undefined),
  }),
}));

import { POST as changePassword } from '../../app/api/admin/account/change-password/route';
import { GET as getActivity } from '../../app/api/admin/account/activity/route';

const fetchMock = vi.fn();
type FetchCall = [string, { method: string; headers: Record<string, string>; body?: string }];

const VALID = { currentPassword: 'old-password-123', newPassword: 'new-password-456!', code: '123456' };

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

function postRequest(body?: unknown, rawText?: string): NextRequest {
  const init: { method: string; body?: string; headers?: Record<string, string> } = { method: 'POST' };
  if (rawText !== undefined) {
    init.body = rawText;
    init.headers = { 'Content-Type': 'application/json' };
  } else if (body !== undefined) {
    init.body = JSON.stringify(body);
    init.headers = { 'Content-Type': 'application/json' };
  }
  return new NextRequest('http://localhost/api/x', init);
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  state.cookie = 'session-token-123';
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('change password route', () => {
  it('refuses without a session: 401 and the backend is never called', async () => {
    state.cookie = undefined;
    const response = await changePassword(postRequest(VALID));
    expect(response.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ['no body', undefined, undefined],
    ['text that is not JSON', undefined, 'not json'],
    ['an empty object', {}, undefined],
    ['a list instead of an object', [VALID], undefined],
    ['a code that is a number', { ...VALID, code: 123456 }, undefined],
    ['a null new password', { ...VALID, newPassword: null }, undefined],
    ['a missing current password', { newPassword: VALID.newPassword, code: VALID.code }, undefined],
  ])('answers 400 for %s and never calls the backend', async (_name, body, rawText) => {
    const response = await changePassword(postRequest(body, rawText));
    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('forwards only the three fields, with the session as a bearer token', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ success: true, data: { passwordChanged: true } }));
    await changePassword(postRequest({ ...VALID, roleId: 'sneaky', admin: true }));
    const [url, init] = fetchMock.mock.calls[0] as FetchCall;
    expect(url).toMatch(/\/admin-panel\/auth\/change-password$/);
    expect(init.method).toBe('POST');
    expect(init.headers['Authorization']).toBe('Bearer session-token-123');
    expect(JSON.parse(init.body!)).toEqual(VALID);
  });

  it('on success answers 200 and removes the session cookie', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ success: true, data: { passwordChanged: true } }));
    const response = await changePassword(postRequest(VALID));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ passwordChanged: true });
    const setCookie = response.headers.get('set-cookie') ?? '';
    expect(setCookie).toMatch(/mlock_admin_token=;/);
    expect(setCookie).toMatch(/1970|Max-Age=0/);
  });

  it('a wrong current password passes the message through and keeps the cookie', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ success: false, error: { code: 'INVALID_CURRENT_PASSWORD', message: 'Your current password is not correct' } }, 400));
    const response = await changePassword(postRequest(VALID));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Your current password is not correct' });
    expect(response.headers.get('set-cookie')).toBeNull();
  });

  it('a lockout passes through as 403 and keeps the cookie', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ success: false, error: { code: 'ACCOUNT_TEMPORARILY_LOCKED', message: 'Too many wrong attempts.' } }, 403));
    const response = await changePassword(postRequest(VALID));
    expect(response.status).toBe(403);
    expect(response.headers.get('set-cookie')).toBeNull();
  });

  it('when the backend cannot be reached it answers 502 and keeps the cookie', async () => {
    fetchMock.mockRejectedValue(new Error('connection refused'));
    const response = await changePassword(postRequest(VALID));
    expect(response.status).toBe(502);
    expect(response.headers.get('set-cookie')).toBeNull();
  });
});

describe('activity route', () => {
  it('refuses without a session: 401 and the backend is never called', async () => {
    state.cookie = undefined;
    const response = await getActivity();
    expect(response.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns the list the backend sent, asking for the right address', async () => {
    const rows = [{ id: 'a', action: 'ADMIN_LOGIN_SUCCEEDED' }];
    fetchMock.mockResolvedValue(jsonResponse({ success: true, data: rows }));
    const response = await getActivity();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(rows);
    const [url, init] = fetchMock.mock.calls[0] as FetchCall;
    expect(url).toMatch(/\/admin-panel\/auth\/activity$/);
    expect(init.method).toBe('GET');
    expect(init.headers['Authorization']).toBe('Bearer session-token-123');
  });
});
