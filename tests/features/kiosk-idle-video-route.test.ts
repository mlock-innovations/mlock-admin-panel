import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { KIOSK_VIDEO_MAX_BYTES } from '@/features/kiosk/lib/kiosk-video';

// The panel's two routes for the kiosk video. They check who is asking, refuse a bad file early, and pass the rest on to the
// backend with the admin's login. The login cookie and the backend call are replaced, so nothing real is contacted.

const mocks = vi.hoisted(() => ({
  token: { value: 'admin-token' as string | undefined },
  backendFetch: vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(),
}));

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (name === 'mlock_admin_token' && mocks.token.value !== undefined ? { name, value: mocks.token.value } : undefined),
  }),
}));
vi.mock('@/lib/backend-fetch', () => ({ backendFetch: mocks.backendFetch }));

import { DELETE, POST } from '@/app/api/admin/app-content/kiosk-idle-video/route';

const PANEL_URL = 'http://localhost/api/admin/app-content/kiosk-idle-video';
const BACKEND_PATH = /\/admin-panel\/app-content\/kiosk-idle-video$/;

const VIDEO = {
  url: 'https://res.cloudinary.com/demo/video/upload/mlock/kiosk/idle.mp4',
  bytes: 16,
  width: 1080,
  height: 1920,
  sha256: 'a'.repeat(64),
  uploadedAt: '2026-10-27T16:20:00.000Z',
};

const backendAnswer = (status: number, body: unknown): Response => new Response(JSON.stringify(body), { status });

function uploadRequest(fields: Record<string, File | string>): NextRequest {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) form.append(name, value);
  return new NextRequest(PANEL_URL, { method: 'POST', body: form });
}

const mp4File = (size = 16): File => new File([new Uint8Array(size)], 'idle.mp4', { type: 'video/mp4' });

beforeEach(() => {
  mocks.token.value = 'admin-token';
  mocks.backendFetch.mockReset();
});

describe('POST: uploading the video', () => {
  it('answers 401 and contacts nobody when there is no login cookie', async () => {
    mocks.token.value = undefined;

    const res = await POST(uploadRequest({ video: mp4File() }));

    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: 'Unauthenticated' });
    expect(mocks.backendFetch).not.toHaveBeenCalled();
  });

  it('answers 400 when the upload has no "video" field', async () => {
    const res = await POST(uploadRequest({ photo: mp4File() }));

    expect(res.status).toBe(400);
    expect(((await res.json()) as { error: string }).error).toMatch(/Choose a video file/);
    expect(mocks.backendFetch).not.toHaveBeenCalled();
  });

  it('refuses a file that is not an MP4 without passing it on', async () => {
    const res = await POST(uploadRequest({ video: new File([new Uint8Array(16)], 'idle.webm', { type: 'video/webm' }) }));

    expect(res.status).toBe(422);
    expect(((await res.json()) as { error: string }).error).toMatch(/not an MP4 video/);
    expect(mocks.backendFetch).not.toHaveBeenCalled();
  });

  it('refuses a video over 50 MB with a 413, without passing it on', async () => {
    const res = await POST(uploadRequest({ video: mp4File(KIOSK_VIDEO_MAX_BYTES + 1) }));

    expect(res.status).toBe(413);
    expect(((await res.json()) as { error: string }).error).toMatch(/The limit is 50 MB/);
    expect(mocks.backendFetch).not.toHaveBeenCalled();
  });

  it("passes a good file to the backend with the admin's login and no hand-set content type", async () => {
    mocks.backendFetch.mockResolvedValue(backendAnswer(201, { success: true, data: { kioskIdleVideo: VIDEO } }));

    await POST(uploadRequest({ video: mp4File() }));

    expect(mocks.backendFetch).toHaveBeenCalledTimes(1);
    const [url, init] = mocks.backendFetch.mock.calls[0] ?? [];
    expect(url).toMatch(BACKEND_PATH);
    expect(init?.method).toBe('POST');
    expect(init?.headers).toEqual({ Authorization: 'Bearer admin-token' });
    const sent = (init?.body as FormData).get('video');
    expect(sent).toBeInstanceOf(File);
    expect((sent as File).name).toBe('idle.mp4');
    expect((sent as File).size).toBe(16);
  });

  it('relays the saved video with its status, and tells browsers not to keep it', async () => {
    mocks.backendFetch.mockResolvedValue(backendAnswer(201, { success: true, data: { kioskIdleVideo: VIDEO } }));

    const res = await POST(uploadRequest({ video: mp4File() }));

    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ kioskIdleVideo: VIDEO });
    expect(res.headers.get('Cache-Control')).toBe('no-store');
  });

  it("passes on the backend's own refusal message", async () => {
    const message = 'This video uses the vp09 codec. Export it as MP4 with H.264 video, which the kiosk plays smoothly.';
    mocks.backendFetch.mockResolvedValue(backendAnswer(422, { success: false, error: { code: 'NOT_H264', message } }));

    const res = await POST(uploadRequest({ video: mp4File() }));

    expect(res.status).toBe(422);
    expect(await res.json()).toEqual({ error: message });
  });

  it('answers 502 with a plain sentence when the backend cannot be reached', async () => {
    mocks.backendFetch.mockRejectedValue(new TypeError('fetch failed'));

    const res = await POST(uploadRequest({ video: mp4File() }));

    expect(res.status).toBe(502);
    expect(((await res.json()) as { error: string }).error).toMatch(/could not be reached/);
  });
});

describe('DELETE: removing the video', () => {
  const removeRequest = (): NextRequest => new NextRequest(PANEL_URL, { method: 'DELETE' });

  it('answers 401 and contacts nobody when there is no login cookie', async () => {
    mocks.token.value = undefined;

    const res = await DELETE(removeRequest());

    expect(res.status).toBe(401);
    expect(mocks.backendFetch).not.toHaveBeenCalled();
  });

  it("asks the backend to delete it with the admin's login, and relays the answer", async () => {
    mocks.backendFetch.mockResolvedValue(backendAnswer(200, { success: true, data: { deleted: true } }));

    const res = await DELETE(removeRequest());

    const [url, init] = mocks.backendFetch.mock.calls[0] ?? [];
    expect(url).toMatch(BACKEND_PATH);
    expect(init?.method).toBe('DELETE');
    expect(init?.headers).toEqual({ Authorization: 'Bearer admin-token' });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ deleted: true });
  });

  it("passes on the backend's message when there is nothing to remove", async () => {
    mocks.backendFetch.mockResolvedValue(backendAnswer(404, { success: false, error: { code: 'NOT_FOUND', message: 'There is no video to remove' } }));

    const res = await DELETE(removeRequest());

    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: 'There is no video to remove' });
  });

  it('answers 502 with a plain sentence when the backend cannot be reached', async () => {
    mocks.backendFetch.mockRejectedValue(new TypeError('fetch failed'));

    const res = await DELETE(removeRequest());

    expect(res.status).toBe(502);
    expect(((await res.json()) as { error: string }).error).toMatch(/could not be reached/);
  });
});
