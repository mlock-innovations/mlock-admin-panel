import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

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

import { forwardToBackend } from '../../lib/admin-proxy';

const SECRET = 'test-forward-secret-0123456789abcdef';
const fetchMock = vi.fn();

interface SentInit {
  method: string;
  body?: string;
  headers: Record<string, string>;
}

function sent(callIndex = 0): SentInit {
  return fetchMock.mock.calls[callIndex]?.[1] as SentInit;
}

function backendAnswers(status: number, body: unknown): void {
  fetchMock.mockResolvedValue({ ok: status < 400, status, text: async () => JSON.stringify(body) });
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

describe('forwardToBackend with PATCH and DELETE', () => {
  it('sends a PATCH with its JSON body and the session token, and returns the backend data', async () => {
    backendAnswers(200, { success: true, data: { id: 'role-1', name: 'Ops' } });
    const res = await forwardToBackend('/admin-panel/roles/role-1', { method: 'PATCH', body: { name: 'Ops' } });
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('/admin-panel/roles/role-1');
    expect(sent().method).toBe('PATCH');
    expect(JSON.parse(sent().body ?? '')).toEqual({ name: 'Ops' });
    expect(sent().headers['Authorization']).toBe('Bearer session-token');
    expect(sent().headers['Content-Type']).toBe('application/json');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ id: 'role-1', name: 'Ops' });
  });

  it('sends a DELETE with no body and no content type', async () => {
    backendAnswers(200, { success: true, data: { roleId: 'role-1' } });
    const res = await forwardToBackend('/admin-panel/roles/role-1', { method: 'DELETE' });
    expect(sent().method).toBe('DELETE');
    expect(sent().body).toBeUndefined();
    expect(sent().headers['Content-Type']).toBeUndefined();
    expect(res.status).toBe(200);
  });

  it('answers 401 and never calls the backend when there is no session cookie', async () => {
    state.cookies = {};
    const patch = await forwardToBackend('/admin-panel/roles/role-1', { method: 'PATCH', body: {} });
    const del = await forwardToBackend('/admin-panel/roles/role-1', { method: 'DELETE' });
    expect(patch.status).toBe(401);
    expect(del.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('passes a backend refusal through with its message and status', async () => {
    backendAnswers(409, { success: false, error: { code: 'ROLE_NAME_TAKEN', message: 'A role with this name already exists. Choose a different name.' } });
    const res = await forwardToBackend('/admin-panel/roles', { method: 'POST', body: { name: 'Ops' } });
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: 'A role with this name already exists. Choose a different name.' });
  });
});
