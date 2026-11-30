import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const state = vi.hoisted(() => ({ cookie: undefined as string | undefined }));

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (name === 'mlock_admin_token' && state.cookie ? { name, value: state.cookie } : undefined),
  }),
}));

import { GET as listInvites, POST as createInvite } from '../../app/api/admin/invites/route';
import { POST as revokeInvite } from '../../app/api/admin/invites/[inviteId]/revoke/route';
import { POST as resendInvite } from '../../app/api/admin/invites/[inviteId]/resend/route';
import { POST as suspendUser } from '../../app/api/admin/roles/users/[userId]/suspend/route';
import { POST as reactivateUser } from '../../app/api/admin/roles/users/[userId]/reactivate/route';
import { POST as resetUserMfa } from '../../app/api/admin/roles/users/[userId]/reset-mfa/route';
import { POST as acceptInvite } from '../../app/api/auth/accept-invite/route';

const ID = '3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e';
const fetchMock = vi.fn();

type IdHandler = (req: NextRequest, ctx: { params: Promise<Record<string, string>> }) => Promise<Response>;

const idRoutes: { name: string; handler: IdHandler; key: string; backendPath: string }[] = [
  { name: 'revoke invite', handler: revokeInvite as unknown as IdHandler, key: 'inviteId', backendPath: `/admin-panel/invites/${ID}/revoke` },
  { name: 'resend invite', handler: resendInvite as unknown as IdHandler, key: 'inviteId', backendPath: `/admin-panel/invites/${ID}/resend` },
  { name: 'suspend user', handler: suspendUser as unknown as IdHandler, key: 'userId', backendPath: `/admin-panel/roles/users/${ID}/suspend` },
  { name: 'reactivate user', handler: reactivateUser as unknown as IdHandler, key: 'userId', backendPath: `/admin-panel/roles/users/${ID}/reactivate` },
  { name: 'reset authenticator', handler: resetUserMfa as unknown as IdHandler, key: 'userId', backendPath: `/admin-panel/roles/users/${ID}/reset-mfa` },
];

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

function postRequest(body?: unknown): NextRequest {
  return new NextRequest('http://localhost/api/x', {
    method: 'POST',
    ...(body === undefined ? {} : { body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } }),
  });
}

function callIdRoute(route: (typeof idRoutes)[number], id: string): Promise<Response> {
  return route.handler(postRequest(), { params: Promise.resolve({ [route.key]: id }) });
}

type FetchCall = [string, { method: string; headers: Record<string, string>; body?: string }];

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  state.cookie = 'session-token-123';
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('signed-in admin routes refuse requests without a session', () => {
  const all: [string, () => Promise<Response>][] = [
    ['list invites', () => listInvites()],
    ['create invite', () => createInvite(postRequest({ email: 'a@b.com', roleId: ID }))],
    ...idRoutes.map((r): [string, () => Promise<Response>] => [r.name, () => callIdRoute(r, ID)]),
  ];

  it.each(all)('%s answers 401 and never calls the backend', async (_name, run) => {
    state.cookie = undefined;
    const response = await run();
    expect(response.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('invites list and create', () => {
  it('lists invites with the session token and returns the data part', async () => {
    fetchMock.mockImplementation(async () => jsonResponse({ success: true, data: [{ id: ID, status: 'pending' }] }));
    const response = await listInvites();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([{ id: ID, status: 'pending' }]);
    const [url, init] = fetchMock.mock.calls[0] as FetchCall;
    expect(url).toContain('/admin-panel/invites');
    expect(init.method).toBe('GET');
    expect(init.headers['Authorization']).toBe('Bearer session-token-123');
  });

  it('forwards only email and roleId when creating an invite', async () => {
    fetchMock.mockImplementation(async () => jsonResponse({ success: true, data: { expiresAt: 'x' } }, 201));
    const response = await createInvite(postRequest({ email: 'new@mlock.in', roleId: ID, isSuperAdmin: true, extra: 1 }));
    expect(response.status).toBe(201);
    const [, init] = fetchMock.mock.calls[0] as FetchCall;
    expect(JSON.parse(init.body ?? '{}')).toEqual({ email: 'new@mlock.in', roleId: ID });
  });

  it('rejects a create request with missing or wrong fields', async () => {
    const missing = await createInvite(postRequest({ email: 'new@mlock.in' }));
    const wrongType = await createInvite(postRequest({ email: 5, roleId: ID }));
    expect(missing.status).toBe(400);
    expect(wrongType.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('routes that act on one invite or one admin', () => {
  it.each(idRoutes)('$name calls the right backend path with the session token', async (route) => {
    fetchMock.mockImplementation(async () => jsonResponse({ success: true, data: { ok: true } }));
    const response = await callIdRoute(route, ID);
    expect(response.status).toBe(200);
    const [url, init] = fetchMock.mock.calls[0] as FetchCall;
    expect(url.endsWith(route.backendPath)).toBe(true);
    expect(init.method).toBe('POST');
    expect(init.headers['Authorization']).toBe('Bearer session-token-123');
  });

  it.each(idRoutes)('$name refuses an id that is not a UUID', async (route) => {
    const response = await callIdRoute(route, '../../auth/logout');
    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('backend problems become clean errors', () => {
  it('passes the backend message and status through (for example a privilege-ceiling refusal)', async () => {
    fetchMock.mockImplementation(async () => jsonResponse({ success: false, message: 'You cannot grant a role with more access than your own' }, 403));
    const response = await callIdRoute(idRoutes[2]!, ID);
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: 'You cannot grant a role with more access than your own' });
  });

  it('turns a non-JSON backend answer into a 502 instead of crashing', async () => {
    fetchMock.mockImplementation(async () => new Response('<html>Bad gateway</html>', { status: 200 }));
    const response = await listInvites();
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: 'The server sent an unexpected response.' });
  });

  it('turns an unreachable backend into a 502', async () => {
    fetchMock.mockRejectedValue(new Error('connect ECONNREFUSED'));
    const response = await listInvites();
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: 'The server could not be reached. Please try again.' });
  });
});

describe('POST /api/auth/accept-invite (public)', () => {
  it('forwards only token, name and password and never sends a session token', async () => {
    fetchMock.mockImplementation(async () => jsonResponse({ success: true, data: { adminId: 'secret-id' } }));
    const response = await acceptInvite(postRequest({ token: 't', name: 'New Person', password: 'a-long-password-1', role: 'superadmin' }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ success: true });
    const [url, init] = fetchMock.mock.calls[0] as FetchCall;
    expect(url).toContain('/admin-panel/auth/accept-invite');
    expect(init.headers['Authorization']).toBeUndefined();
    expect(JSON.parse(init.body ?? '{}')).toEqual({ token: 't', name: 'New Person', password: 'a-long-password-1' });
  });

  it('rejects a request with missing fields without calling the backend', async () => {
    const response = await acceptInvite(postRequest({ token: 't', name: 'New Person' }));
    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('passes the backend refusal message through (expired or used link)', async () => {
    fetchMock.mockImplementation(async () => jsonResponse({ success: false, message: 'This invitation is no longer valid' }, 400));
    const response = await acceptInvite(postRequest({ token: 't', name: 'N', password: 'a-long-password-1' }));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'This invitation is no longer valid' });
  });
});
