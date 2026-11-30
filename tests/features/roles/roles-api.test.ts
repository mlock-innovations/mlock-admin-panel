import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRole, deleteRole, fetchCatalogue, updateRole } from '@/features/roles/api/roles.api';

const fetchMock = vi.fn();

interface SentInit {
  method?: string;
  body?: string;
  headers?: Record<string, string>;
}

function sentUrl(): string {
  return String(fetchMock.mock.calls[0]?.[0]);
}

function sentInit(): SentInit {
  return (fetchMock.mock.calls[0]?.[1] ?? {}) as SentInit;
}

function answer(status: number, body: unknown): void {
  fetchMock.mockResolvedValue({ ok: status < 400, status, json: async () => body });
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('role editor API calls', () => {
  it('fetches the permission catalogue', async () => {
    answer(200, { resources: [{ resource: 'stations', label: 'Stations', actions: [{ action: 'read', label: 'View' }] }] });
    const catalogue = await fetchCatalogue();
    expect(sentUrl()).toBe('/api/admin/roles/catalogue');
    expect(catalogue.resources[0]?.resource).toBe('stations');
  });

  it('creates a role by posting its name, description and permissions', async () => {
    answer(201, { id: 'r1', name: 'Ops', description: null, permissions: { stations: ['read'] }, is_system: false, created_at: 'now' });
    const role = await createRole({ name: 'Ops', permissions: { stations: ['read'] } });
    expect(sentUrl()).toBe('/api/admin/roles');
    expect(sentInit().method).toBe('POST');
    expect(sentInit().headers?.['Content-Type']).toBe('application/json');
    expect(JSON.parse(sentInit().body ?? '')).toEqual({ name: 'Ops', permissions: { stations: ['read'] } });
    expect(role.id).toBe('r1');
  });

  it('edits a role by patching only what changed', async () => {
    answer(200, { id: 'r1', name: 'Ops 2', description: null, permissions: {}, is_system: false, created_at: 'now' });
    await updateRole('r1', { name: 'Ops 2' });
    expect(sentUrl()).toBe('/api/admin/roles/r1');
    expect(sentInit().method).toBe('PATCH');
    expect(JSON.parse(sentInit().body ?? '')).toEqual({ name: 'Ops 2' });
  });

  it('deletes a role', async () => {
    answer(200, { roleId: 'r1' });
    await deleteRole('r1');
    expect(sentUrl()).toBe('/api/admin/roles/r1');
    expect(sentInit().method).toBe('DELETE');
    expect(sentInit().body).toBeUndefined();
  });

  it('turns a refusal into an error carrying the backend message', async () => {
    answer(409, { error: 'A role with this name already exists. Choose a different name.' });
    await expect(createRole({ name: 'Ops', permissions: {} })).rejects.toThrow('A role with this name already exists. Choose a different name.');
  });

  it('falls back to a plain message when the reply has no body', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 500, json: async () => { throw new Error('not json'); } });
    await expect(deleteRole('r1')).rejects.toThrow('Request failed: 500');
  });
});
