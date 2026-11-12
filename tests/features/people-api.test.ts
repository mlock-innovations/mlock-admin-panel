import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  fetchInvites,
  reactivateAdmin,
  resendInvite,
  resetAdminMfa,
  revokeInvite,
  sendInvite,
  suspendAdmin,
} from '@/features/roles/api/people.api';

const fetchMock = vi.fn();
const ID = '3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

type Call = [string, { method?: string; body?: string; headers?: Record<string, string> } | undefined];

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('people api', () => {
  it('fetchInvites reads the invites route', async () => {
    fetchMock.mockImplementation(async () => jsonResponse([{ id: ID, status: 'pending' }]));
    const result = await fetchInvites();
    expect(result).toEqual([{ id: ID, status: 'pending' }]);
    expect((fetchMock.mock.calls[0] as Call)[0]).toBe('/api/admin/invites');
  });

  it('sendInvite posts the trimmed email and the role id', async () => {
    fetchMock.mockImplementation(async () => jsonResponse({ expiresAt: 'x' }, 201));
    await sendInvite('  new@mlock.in ', ID);
    const [url, init] = fetchMock.mock.calls[0] as Call;
    expect(url).toBe('/api/admin/invites');
    expect(init?.method).toBe('POST');
    expect(JSON.parse(init?.body ?? '{}')).toEqual({ email: 'new@mlock.in', roleId: ID });
  });

  it('revokeInvite and resendInvite post to the right paths', async () => {
    fetchMock.mockImplementation(async () => jsonResponse({ ok: true }));
    await revokeInvite(ID);
    await resendInvite(ID);
    expect((fetchMock.mock.calls[0] as Call)[0]).toBe(`/api/admin/invites/${ID}/revoke`);
    expect((fetchMock.mock.calls[1] as Call)[0]).toBe(`/api/admin/invites/${ID}/resend`);
    expect((fetchMock.mock.calls[0] as Call)[1]?.method).toBe('POST');
  });

  it.each([
    ['suspend', suspendAdmin],
    ['reactivate', reactivateAdmin],
    ['reset-mfa', resetAdminMfa],
  ] as const)('%s posts to the right admin path', async (name, fn) => {
    fetchMock.mockImplementation(async () => jsonResponse({ ok: true }));
    await fn(ID);
    const [url, init] = fetchMock.mock.calls[0] as Call;
    expect(url).toBe(`/api/admin/roles/users/${ID}/${name}`);
    expect(init?.method).toBe('POST');
  });

  it('turns a 401 into a clear "session expired" message', async () => {
    fetchMock.mockImplementation(async () => jsonResponse({ error: 'Unauthenticated' }, 401));
    await expect(fetchInvites()).rejects.toThrow('Your session has expired. Please sign in again.');
  });

  it('shows the error message the panel route returned', async () => {
    fetchMock.mockImplementation(async () => jsonResponse({ error: 'You cannot grant a role with more access than your own' }, 403));
    await expect(sendInvite('a@b.com', ID)).rejects.toThrow('You cannot grant a role with more access than your own');
  });

  it('falls back to a status message when the error has no body', async () => {
    fetchMock.mockImplementation(async () => new Response('oops', { status: 500 }));
    await expect(revokeInvite(ID)).rejects.toThrow('Request failed: 500');
  });

  it('encodes ids so they cannot change the path', async () => {
    fetchMock.mockImplementation(async () => jsonResponse({ ok: true }));
    await suspendAdmin('a/b');
    expect((fetchMock.mock.calls[0] as Call)[0]).toBe('/api/admin/roles/users/a%2Fb/suspend');
  });
});
