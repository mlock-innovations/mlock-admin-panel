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

import { GET as listRoles, POST as createRole } from '../../app/api/admin/roles/route';
import { GET as getCatalogue } from '../../app/api/admin/roles/catalogue/route';
import { PATCH as editRole, DELETE as deleteRole } from '../../app/api/admin/roles/[roleId]/route';

const SECRET = 'test-forward-secret-0123456789abcdef';
const ROLE_ID = '3f2b8a52-6f0e-4d57-9a6e-1c2d3e4f5a6b';
const fetchMock = vi.fn();

interface SentInit {
  method: string;
  body?: string;
  headers: Record<string, string>;
}

function sent(callIndex = 0): SentInit {
  return fetchMock.mock.calls[callIndex]?.[1] as SentInit;
}

function sentUrl(callIndex = 0): string {
  return String(fetchMock.mock.calls[callIndex]?.[0]);
}

function backendAnswers(status: number, body: unknown): void {
  fetchMock.mockResolvedValue({ ok: status < 400, status, text: async () => JSON.stringify(body) });
}

function request(method: string, url: string, body?: unknown): NextRequest {
  return new NextRequest(url, {
    method,
    ...(body === undefined ? {} : { body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } }),
  });
}

const withId = (id: string) => ({ params: Promise.resolve({ roleId: id }) });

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

describe('roles proxy: reading', () => {
  it('lists roles from the backend with the session token', async () => {
    backendAnswers(200, { success: true, data: [{ id: 'r1', name: 'Ops' }] });
    const res = await listRoles();
    expect(sentUrl().endsWith('/admin-panel/roles')).toBe(true);
    expect(sent().method).toBe('GET');
    expect(sent().headers['Authorization']).toBe('Bearer session-token');
    expect(await res.json()).toEqual([{ id: 'r1', name: 'Ops' }]);
  });

  it('fetches the permission catalogue', async () => {
    backendAnswers(200, { success: true, data: { resources: [{ resource: 'stations' }] } });
    const res = await getCatalogue();
    expect(sentUrl().endsWith('/admin-panel/roles/catalogue')).toBe(true);
    expect(await res.json()).toEqual({ resources: [{ resource: 'stations' }] });
  });

  it('answers 401 and never calls the backend without a session cookie', async () => {
    state.cookies = {};
    expect((await getCatalogue()).status).toBe(401);
    expect((await listRoles()).status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('roles proxy: creating', () => {
  it('forwards only the name, description and permissions', async () => {
    backendAnswers(201, { success: true, data: { id: 'r2', name: 'Ops' } });
    const res = await createRole(request('POST', 'http://localhost/api/admin/roles', { name: 'Ops', permissions: { stations: ['read'] }, is_system: true, id: 'x' }));
    expect(sentUrl().endsWith('/admin-panel/roles')).toBe(true);
    expect(sent().method).toBe('POST');
    expect(JSON.parse(sent().body ?? '')).toEqual({ name: 'Ops', permissions: { stations: ['read'] } });
    expect(res.status).toBe(201);
  });

  it('refuses a body with no name with a 400 and never calls the backend', async () => {
    const res = await createRole(request('POST', 'http://localhost/api/admin/roles', { permissions: {} }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Give the role a name.' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows the backend message when the name is already taken', async () => {
    backendAnswers(409, { success: false, error: { code: 'ROLE_NAME_TAKEN', message: 'A role with this name already exists. Choose a different name.' } });
    const res = await createRole(request('POST', 'http://localhost/api/admin/roles', { name: 'Ops', permissions: {} }));
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: 'A role with this name already exists. Choose a different name.' });
  });
});

describe('roles proxy: editing and deleting', () => {
  it('forwards an edit to that role with only the allowed fields', async () => {
    backendAnswers(200, { success: true, data: { id: ROLE_ID, name: 'New' } });
    await editRole(request('PATCH', `http://localhost/api/admin/roles/${ROLE_ID}`, { name: 'New', is_system: false }), withId(ROLE_ID));
    expect(sentUrl().endsWith(`/admin-panel/roles/${ROLE_ID}`)).toBe(true);
    expect(sent().method).toBe('PATCH');
    expect(JSON.parse(sent().body ?? '')).toEqual({ name: 'New' });
  });

  it('refuses an edit for an id that is not a UUID, without calling the backend', async () => {
    const res = await editRole(request('PATCH', 'http://localhost/api/admin/roles/..%2Fusers', { name: 'New' }), withId('../users'));
    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refuses an edit that changes nothing', async () => {
    const res = await editRole(request('PATCH', `http://localhost/api/admin/roles/${ROLE_ID}`, { is_system: true }), withId(ROLE_ID));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Nothing to change.' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('forwards a delete to that role', async () => {
    backendAnswers(200, { success: true, data: { roleId: ROLE_ID } });
    await deleteRole(request('DELETE', `http://localhost/api/admin/roles/${ROLE_ID}`), withId(ROLE_ID));
    expect(sentUrl().endsWith(`/admin-panel/roles/${ROLE_ID}`)).toBe(true);
    expect(sent().method).toBe('DELETE');
    expect(sent().body).toBeUndefined();
  });

  it('refuses a delete for an id that is not a UUID, without calling the backend', async () => {
    const res = await deleteRole(request('DELETE', 'http://localhost/api/admin/roles/nope'), withId('nope'));
    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
