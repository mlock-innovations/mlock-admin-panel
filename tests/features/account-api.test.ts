import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { changePassword, fetchMyActivity } from '@/features/account/api/account.api';

const fetchMock = vi.fn();

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('changePassword', () => {
  const input = { currentPassword: 'old-password-123', newPassword: 'new-password-456', code: ' 123456 ' };

  it('sends the three fields to the panel route, with the code trimmed', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ passwordChanged: true }));
    await changePassword(input);
    const [url, init] = fetchMock.mock.calls[0] as [string, { method: string; body: string }];
    expect(url).toBe('/api/admin/account/change-password');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual({ currentPassword: 'old-password-123', newPassword: 'new-password-456', code: '123456' });
  });

  it('shows the message the server gave when it refuses', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ error: 'Your current password is not correct' }, 400));
    await expect(changePassword(input)).rejects.toThrow('Your current password is not correct');
  });

  it('says the session expired on a 401', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ error: 'Unauthenticated' }, 401));
    await expect(changePassword(input)).rejects.toThrow('Your session has expired. Please sign in again.');
  });

  it('uses a plain fallback when the server answers with something unreadable', async () => {
    fetchMock.mockResolvedValue(new Response('oops', { status: 500 }));
    await expect(changePassword(input)).rejects.toThrow('Could not change your password. Please try again.');
  });
});

describe('fetchMyActivity', () => {
  it('returns the list the server sent', async () => {
    const rows = [{ id: 'a', action: 'ADMIN_LOGOUT', entityType: 'admin_user', ipAddress: null, userAgent: null, createdAt: '2026-10-12T10:00:00.000Z' }];
    fetchMock.mockResolvedValue(jsonResponse(rows));
    await expect(fetchMyActivity()).resolves.toEqual(rows);
  });

  it('refuses an answer that is not a list', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ nope: true }));
    await expect(fetchMyActivity()).rejects.toThrow('Could not load your recent activity.');
  });

  it('says the session expired on a 401', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ error: 'Unauthenticated' }, 401));
    await expect(fetchMyActivity()).rejects.toThrow('Your session has expired. Please sign in again.');
  });

  it('uses a plain fallback on a server error', async () => {
    fetchMock.mockResolvedValue(new Response('oops', { status: 500 }));
    await expect(fetchMyActivity()).rejects.toThrow('Could not load your recent activity.');
  });
});
