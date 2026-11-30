import { NextResponse } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/admin/app-content/kiosk-restart/route';

// The route that carries the Restart kiosks button to the backend. The backend checks the permission and keeps the audit entry.

const proxyToBackend = vi.hoisted(() => vi.fn<(method: string, path: string, body?: unknown) => Promise<Response>>());

vi.mock('@/app/api/admin/app-content/_proxy', () => ({ proxyToBackend }));

beforeEach(() => {
  proxyToBackend.mockReset();
});

describe('POST /api/admin/app-content/kiosk-restart', () => {
  it('asks the backend to restart the kiosks, with no body', async () => {
    proxyToBackend.mockResolvedValue(NextResponse.json({ restartNumber: 4 }));

    await POST();

    expect(proxyToBackend.mock.calls).toEqual([['POST', '/admin-panel/app-content/kiosk-restart']]);
  });

  it("passes the backend's answer on, including a refusal", async () => {
    proxyToBackend.mockResolvedValueOnce(NextResponse.json({ restartNumber: 4 }));
    const accepted = await POST();
    expect(accepted.status).toBe(200);
    expect(await accepted.json()).toEqual({ restartNumber: 4 });

    proxyToBackend.mockResolvedValueOnce(NextResponse.json({ error: 'Forbidden' }, { status: 403 }));
    const refused = await POST();
    expect(refused.status).toBe(403);
    expect(await refused.json()).toEqual({ error: 'Forbidden' });
  });
});
