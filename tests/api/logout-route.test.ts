import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ cookie: undefined as string | undefined }));

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (name === 'mlock_admin_token' && state.cookie ? { name, value: state.cookie } : undefined),
  }),
}));

import { POST } from '../../app/api/auth/logout/route';

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  state.cookie = undefined;
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('POST /api/auth/logout', () => {
  it('revokes the session on the backend with the cookie token and clears the cookie', async () => {
    state.cookie = 'session-token-123';
    fetchMock.mockResolvedValue({ ok: true });

    const response = await POST();
    const body = (await response.json()) as { success: boolean; sessionRevoked: boolean };

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, { method: string; headers: Record<string, string> }];
    expect(url).toContain('/admin-panel/auth/logout');
    expect(init.method).toBe('POST');
    expect(init.headers['Authorization']).toBe('Bearer session-token-123');
    expect(body).toEqual({ success: true, sessionRevoked: true });
    expect(response.headers.get('set-cookie')).toMatch(/mlock_admin_token=;/);
  });

  it('still clears the cookie when the backend cannot be reached', async () => {
    state.cookie = 'session-token-123';
    fetchMock.mockRejectedValue(new Error('connect ECONNREFUSED'));
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const response = await POST();
    const body = (await response.json()) as { success: boolean; sessionRevoked: boolean };

    expect(body).toEqual({ success: true, sessionRevoked: false });
    expect(response.headers.get('set-cookie')).toMatch(/mlock_admin_token=;/);
    errorSpy.mockRestore();
  });

  it('does not call the backend when there is no session cookie, and still clears it', async () => {
    const response = await POST();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(response.headers.get('set-cookie')).toMatch(/mlock_admin_token=;/);
  });
});
