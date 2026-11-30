import { NextResponse } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from '@/app/api/admin/kiosk-devices/route';

// The route that carries the kiosk list (which kiosks have restarted) to the panel. The backend checks the hardware read permission.

const proxyToBackend = vi.hoisted(() => vi.fn<(method: string, path: string, body?: unknown) => Promise<Response>>());

vi.mock('@/app/api/admin/app-content/_proxy', () => ({ proxyToBackend }));

beforeEach(() => {
  proxyToBackend.mockReset();
});

describe('GET /api/admin/kiosk-devices', () => {
  it('asks the backend for the kiosk list, with no body', async () => {
    proxyToBackend.mockResolvedValue(NextResponse.json({ devices: [] }));

    await GET();

    expect(proxyToBackend.mock.calls).toEqual([['GET', '/admin-panel/kiosks']]);
  });

  it("passes the backend's answer on, including a refusal", async () => {
    const list = { devices: [], restartNumber: 4, restartSummary: { total: 0, restarted: 0, waiting: 0, notReporting: 0 } };
    proxyToBackend.mockResolvedValueOnce(NextResponse.json(list));
    const accepted = await GET();
    expect(accepted.status).toBe(200);
    expect(await accepted.json()).toEqual(list);

    proxyToBackend.mockResolvedValueOnce(NextResponse.json({ error: 'Forbidden' }, { status: 403 }));
    const refused = await GET();
    expect(refused.status).toBe(403);
    expect(await refused.json()).toEqual({ error: 'Forbidden' });
  });
});
