import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ cookie: undefined as string | undefined }));

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (name === 'mlock_admin_token' && state.cookie ? { name, value: state.cookie } : undefined),
  }),
}));

import { GET } from '../../app/api/auth/me/route';

const fetchMock = vi.fn();

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

const backendAdmin = {
  id: 'a1',
  name: 'Asha',
  email: 'asha@mlock.in',
  roleId: 'r1',
  roleName: 'Support Lead',
  permissions: { bookings: ['read'] },
};

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  state.cookie = 'session-token-123';
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('GET /api/auth/me', () => {
  it('answers 401 without a session cookie and never calls the backend', async () => {
    state.cookie = undefined;
    const response = await GET();
    expect(response.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns the current role and permissions from the backend, using the session token', async () => {
    fetchMock.mockImplementation(async () => jsonResponse({ success: true, data: backendAdmin }));
    const response = await GET();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      admin: { adminId: 'a1', name: 'Asha', email: 'asha@mlock.in', role: 'Support Lead', permissions: { bookings: ['read'] } },
    });
    const [url, init] = fetchMock.mock.calls[0] as [string, { headers: Record<string, string> }];
    expect(url).toContain('/admin-panel/auth/me');
    expect(init.headers['Authorization']).toBe('Bearer session-token-123');
  });

  it('does not pass along fields the panel does not need', async () => {
    fetchMock.mockImplementation(async () => jsonResponse({ success: true, data: { ...backendAdmin, password_hash: 'x' } }));
    const body = (await (await GET()).json()) as { admin: Record<string, unknown> };
    expect(body.admin['password_hash']).toBeUndefined();
  });

  it('passes a backend 401 (suspended, reset or expired session) through as 401', async () => {
    fetchMock.mockImplementation(async () => jsonResponse({ success: false, message: 'Invalid admin token' }, 401));
    const response = await GET();
    expect(response.status).toBe(401);
  });

  it('answers 502 when the backend sends something unexpected', async () => {
    fetchMock.mockImplementation(async () => jsonResponse({ success: true, data: 'nonsense' }));
    const response = await GET();
    expect(response.status).toBe(502);
  });

  it('is never cached', async () => {
    fetchMock.mockImplementation(async () => jsonResponse({ success: true, data: backendAdmin }));
    const response = await GET();
    expect(response.headers.get('cache-control')).toBe('no-store');
  });
});
