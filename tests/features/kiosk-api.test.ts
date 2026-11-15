import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UploadCancelledError, fetchKioskContent, removeKioskIdleVideo, requestKioskRestart, uploadKioskIdleVideo } from '@/features/kiosk/api/kiosk.api';
import type { KioskIdleVideo, KioskSettings } from '@/features/kiosk/types/kiosk.types';

// How the panel talks to the server about the kiosk: loading, uploading the idle video (with progress and a Cancel), and removing it.
// The browser's XMLHttpRequest is replaced by a fake, so each test decides when progress arrives and how the server answers.

const VIDEO_ROUTE = '/api/admin/app-content/kiosk-idle-video';

const VIDEO: KioskIdleVideo = {
  url: 'https://res.cloudinary.com/demo/video/upload/mlock/kiosk/idle.mp4',
  bytes: 12_345_678,
  width: 1080,
  height: 1920,
  sha256: 'a'.repeat(64),
  uploadedAt: '2026-10-27T16:20:00.000Z',
};

const SETTINGS: KioskSettings = {
  supportPhone: '+919876543210',
  idleStartSeconds: 30,
  quietIdleSeconds: 60,
  helpIdleSeconds: 60,
  idleMode: 'video',
  idleMessages: [],
  appQrUrl: '',
  idleVideoFullScreen: false,
  idleShowQr: true,
};

interface ProgressLike {
  lengthComputable: boolean;
  loaded: number;
  total: number;
}

class FakeXhr {
  static last: FakeXhr | undefined;
  method = '';
  url = '';
  body: unknown = null;
  status = 0;
  responseText = '';
  aborted = false;
  upload: { onprogress: ((event: ProgressLike) => void) | null } = { onprogress: null };
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onabort: (() => void) | null = null;

  constructor() {
    FakeXhr.last = this;
  }
  open(method: string, url: string): void {
    this.method = method;
    this.url = url;
  }
  send(body: unknown): void {
    this.body = body;
  }
  abort(): void {
    this.aborted = true;
    this.onabort?.();
  }
  reply(status: number, text: string): void {
    this.status = status;
    this.responseText = text;
    this.onload?.();
  }
}

function sent(): FakeXhr {
  const request = FakeXhr.last;
  if (request === undefined) throw new Error('No upload request was made');
  return request;
}

const chosenFile = (): File => new File([new Uint8Array(16)], 'idle.mp4', { type: 'video/mp4' });

beforeEach(() => {
  FakeXhr.last = undefined;
  vi.stubGlobal('XMLHttpRequest', FakeXhr);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('uploadKioskIdleVideo', () => {
  it('sends the file as the "video" field to the kiosk video route', () => {
    const pending = uploadKioskIdleVideo(chosenFile());
    pending.catch(() => undefined);

    const request = sent();
    expect(request.method).toBe('POST');
    expect(request.url).toBe(VIDEO_ROUTE);
    expect(request.body).toBeInstanceOf(FormData);
    const field = (request.body as FormData).get('video');
    expect(field).toBeInstanceOf(File);
    expect((field as File).name).toBe('idle.mp4');
  });

  it('reports progress as a whole percent and ignores progress with no known total', () => {
    const onProgress = vi.fn<(percent: number) => void>();
    const pending = uploadKioskIdleVideo(chosenFile(), { onProgress });
    pending.catch(() => undefined);

    sent().upload.onprogress?.({ lengthComputable: true, loaded: 1, total: 3 });
    sent().upload.onprogress?.({ lengthComputable: false, loaded: 50, total: 0 });
    sent().upload.onprogress?.({ lengthComputable: true, loaded: 3, total: 3 });

    expect(onProgress.mock.calls).toEqual([[33], [100]]);
  });

  it('gives back the saved video once the server accepts it', async () => {
    const pending = uploadKioskIdleVideo(chosenFile());
    sent().reply(201, JSON.stringify({ kioskIdleVideo: VIDEO }));

    await expect(pending).resolves.toEqual(VIDEO);
  });

  it("fails with the server's own words when it refuses the video", async () => {
    const pending = uploadKioskIdleVideo(chosenFile());
    const outcome = expect(pending).rejects.toThrow('This video uses the vp09 codec. Export it as MP4 with H.264 video.');
    sent().reply(422, JSON.stringify({ error: 'This video uses the vp09 codec. Export it as MP4 with H.264 video.' }));

    await outcome;
  });

  it('still explains a refusal that has no readable message, such as a web page from a server in the middle', async () => {
    const pending = uploadKioskIdleVideo(chosenFile());
    const outcome = expect(pending).rejects.toThrow(/too large. The limit is 50 MB/);
    sent().reply(413, '<html><body>Request Entity Too Large</body></html>');

    await outcome;
  });

  it('fails with a connection message when the server cannot be reached', async () => {
    const pending = uploadKioskIdleVideo(chosenFile());
    const outcome = expect(pending).rejects.toThrow(/could not reach the server/);
    sent().onerror?.();

    await outcome;
  });

  it('stops the upload and fails with UploadCancelledError when cancelled', async () => {
    const controller = new AbortController();
    const pending = uploadKioskIdleVideo(chosenFile(), { signal: controller.signal });
    const outcome = expect(pending).rejects.toBeInstanceOf(UploadCancelledError);

    controller.abort();

    await outcome;
    expect(sent().aborted).toBe(true);
  });

  it('does not even start when it was already cancelled', async () => {
    const controller = new AbortController();
    controller.abort();

    await expect(uploadKioskIdleVideo(chosenFile(), { signal: controller.signal })).rejects.toBeInstanceOf(UploadCancelledError);
    expect(FakeXhr.last).toBeUndefined();
  });

  it('sends the admin to the login page when the session has ended', async () => {
    const location = { href: '' };
    vi.stubGlobal('window', { location });
    const pending = uploadKioskIdleVideo(chosenFile());
    const outcome = expect(pending).rejects.toThrow('Unauthenticated');

    sent().reply(401, JSON.stringify({ error: 'Unauthenticated' }));

    await outcome;
    expect(location.href).toBe('/login');
  });

  it('fails clearly when the server says yes but sends no video back', async () => {
    const pending = uploadKioskIdleVideo(chosenFile());
    const outcome = expect(pending).rejects.toThrow(/Reload the page/);
    sent().reply(201, JSON.stringify({}));

    await outcome;
  });
});

describe('fetchKioskContent', () => {
  it('loads the settings together with the video, and never uses a saved copy', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ kioskSettings: SETTINGS, kioskIdleVideo: VIDEO }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchKioskContent()).resolves.toEqual({ settings: SETTINGS, video: VIDEO });
    expect(fetchMock).toHaveBeenCalledWith('/api/admin/app-content', { cache: 'no-store' });
  });

  it('says there is no video when the server has none, or does not mention one', async () => {
    vi.stubGlobal('fetch', vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ kioskSettings: SETTINGS, kioskIdleVideo: null }), { status: 200 })));
    await expect(fetchKioskContent()).resolves.toEqual({ settings: SETTINGS, video: null });

    vi.stubGlobal('fetch', vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ kioskSettings: SETTINGS }), { status: 200 })));
    await expect(fetchKioskContent()).resolves.toEqual({ settings: SETTINGS, video: null });
  });
});

describe('removeKioskIdleVideo', () => {
  it('asks the server to delete the video', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ deleted: true }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(removeKioskIdleVideo()).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledWith(VIDEO_ROUTE, { method: 'DELETE' });
  });

  it("fails with the server's words when there is nothing to remove", async () => {
    vi.stubGlobal('fetch', vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ error: 'There is no video to remove' }), { status: 404 })));

    await expect(removeKioskIdleVideo()).rejects.toThrow('There is no video to remove');
  });
});

const RESTART_ROUTE = '/api/admin/app-content/kiosk-restart';

describe('requestKioskRestart', () => {
  it('asks the server to restart the kiosks and gives back the new restart number', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ restartNumber: 3 }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(requestKioskRestart()).resolves.toBe(3);
    expect(fetchMock).toHaveBeenCalledWith(RESTART_ROUTE, { method: 'POST' });
  });

  it("fails with the server's words when it refuses", async () => {
    vi.stubGlobal('fetch', vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ error: 'You do not have permission to do this' }), { status: 403 })));

    await expect(requestKioskRestart()).rejects.toThrow('You do not have permission to do this');
  });

  it('fails clearly when the server says yes but sends no restart number', async () => {
    vi.stubGlobal('fetch', vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({}), { status: 200 })));

    await expect(requestKioskRestart()).rejects.toThrow(/did not confirm/);
  });
});
