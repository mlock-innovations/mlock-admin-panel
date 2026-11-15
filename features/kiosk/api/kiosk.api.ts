import { describeUploadFailure } from '../lib/kiosk-video-text';
import type { KioskDevicesResult, KioskDeviceStatus, KioskIdleVideo, KioskRestartState, KioskRestartSummary, KioskSettings } from '../types/kiosk.types';

const APP_CONTENT_URL = '/api/admin/app-content';
const VIDEO_URL = '/api/admin/app-content/kiosk-idle-video';
const RESTART_URL = '/api/admin/app-content/kiosk-restart';
const DEVICES_URL = '/api/admin/kiosk-devices';

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.status === 401) { window.location.href = '/login'; throw new Error('Unauthenticated'); }
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { error?: string };
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

interface AppContentReply {
  kioskSettings: KioskSettings;
  /** The server leaves it out, or sends null, when no video has been uploaded. */
  kioskIdleVideo?: KioskIdleVideo | null;
}

export interface KioskContent {
  settings: KioskSettings;
  video: KioskIdleVideo | null;
}

// The server sends the kiosk settings and the idle video together with the rest of the app content, so one call gets them.
export async function fetchKioskContent(): Promise<KioskContent> {
  const res = await fetch(APP_CONTENT_URL, { cache: 'no-store' });
  const data = await handleResponse<AppContentReply>(res);
  return { settings: data.kioskSettings, video: data.kioskIdleVideo ?? null };
}

export async function updateKioskSettings(payload: KioskSettings): Promise<void> {
  const res = await fetch('/api/admin/app-content/kiosk-settings', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  await handleResponse<unknown>(res);
}

export async function removeKioskIdleVideo(): Promise<void> {
  const res = await fetch(VIDEO_URL, { method: 'DELETE' });
  await handleResponse<unknown>(res);
}

/** Asks every kiosk to restart itself once nobody is using it. Gives back the new restart number. */
export async function requestKioskRestart(): Promise<number> {
  const res = await fetch(RESTART_URL, { method: 'POST' });
  const data = await handleResponse<{ restartNumber?: unknown } | null>(res);
  const restartNumber = data?.restartNumber;
  if (typeof restartNumber !== 'number') throw new Error('The server did not confirm the restart. Reload the page and try again.');
  return restartNumber;
}

const UNREADABLE_DEVICES = 'The server sent a kiosk list the panel could not read. Reload the page and try again.';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isRestartState(value: unknown): value is KioskRestartState {
  return value === 'restarted' || value === 'waiting' || value === 'not_reporting';
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

/** Keeps only what the screen needs from one kiosk. Gives null when the kiosk is not what was promised. */
function readDevice(value: unknown): KioskDeviceStatus | null {
  if (!isRecord(value)) return null;
  const { id, name, stationName, status, appVersion, lastSeenAt, restartState } = value;
  if (typeof id !== 'string' || typeof name !== 'string' || typeof stationName !== 'string') return null;
  if (status !== 'active' && status !== 'revoked') return null;
  if (lastSeenAt !== null && typeof lastSeenAt !== 'string') return null;
  if (restartState !== null && !isRestartState(restartState)) return null;
  return { id, name, stationName, status, appVersion: typeof appVersion === 'string' && appVersion !== '' ? appVersion : null, lastSeenAt, restartState };
}

function readSummary(value: unknown): KioskRestartSummary | null {
  if (!isRecord(value)) return null;
  const { total, restarted, waiting, notReporting } = value;
  if (!isCount(total) || !isCount(restarted) || !isCount(waiting) || !isCount(notReporting)) return null;
  return { total, restarted, waiting, notReporting };
}

/**
 * Asks which kiosks have restarted since the last Restart request. It never throws: the answer says whether the list
 * came back, the admin may not see it (a 403, which is not a failure), or something went wrong.
 */
export async function fetchKioskDevices(): Promise<KioskDevicesResult> {
  let res: Response;
  try {
    res = await fetch(DEVICES_URL, { cache: 'no-store' });
  } catch {
    return { kind: 'failed', message: 'Could not reach the server. Check your connection.' };
  }
  if (res.status === 401) {
    window.location.href = '/login';
    return { kind: 'failed', message: 'Your session has ended. Sign in again.' };
  }
  if (res.status === 403) return { kind: 'no-access' };

  const body: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const text = isRecord(body) && typeof body.error === 'string' && body.error !== '' ? body.error : `Request failed: ${res.status}`;
    return { kind: 'failed', message: text };
  }

  if (!isRecord(body) || !Array.isArray(body.devices) || !isCount(body.restartNumber)) return { kind: 'failed', message: UNREADABLE_DEVICES };
  const summary = readSummary(body.restartSummary);
  if (summary === null) return { kind: 'failed', message: UNREADABLE_DEVICES };
  const devices: KioskDeviceStatus[] = [];
  for (const item of body.devices) {
    const device = readDevice(item);
    if (device === null) return { kind: 'failed', message: UNREADABLE_DEVICES };
    devices.push(device);
  }
  return { kind: 'ok', devices, restartNumber: body.restartNumber, summary };
}

const UNREADABLE_REGISTER =
  'The server did not send the new screen credential. The screen may still have been registered: check the list, revoke it if it appears, and register it again.';

// Deliberately loose: the real format is the server's business, and refusing a good credential would lose it for good.
const CREDENTIAL_SHAPE = /^Kiosk \S+\.\S+$/;

/** A screen that was just registered. The credential is shown to the admin once and kept nowhere else. */
export interface RegisteredKiosk {
  id: string;
  name: string;
  credential: string;
}

/** Registers a kiosk screen at a station. Gives back its credential, which the server can never show again. */
export async function registerKioskDevice(stationId: string, name: string): Promise<RegisteredKiosk> {
  const res = await fetch(DEVICES_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ station_id: stationId, name }),
  });
  let data: unknown;
  try {
    data = await handleResponse<unknown>(res);
  } catch (error) {
    // A successful answer that cannot be read: the screen may exist while its credential is lost.
    if (error instanceof SyntaxError) throw new Error(UNREADABLE_REGISTER);
    throw error;
  }
  if (!isRecord(data)) throw new Error(UNREADABLE_REGISTER);
  const device = data.device;
  const credential = data.credential;
  if (!isRecord(device) || typeof device.id !== 'string' || typeof device.name !== 'string') throw new Error(UNREADABLE_REGISTER);
  if (typeof credential !== 'string' || !CREDENTIAL_SHAPE.test(credential)) throw new Error(UNREADABLE_REGISTER);
  return { id: device.id, name: device.name, credential };
}

/** Revokes a kiosk screen. It stops working on its next request. The reason is kept in the audit log. */
export async function revokeKioskDevice(kioskId: string, reason: string): Promise<void> {
  const res = await fetch(`${DEVICES_URL}/${encodeURIComponent(kioskId)}/revoke`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason }),
  });
  await handleResponse<unknown>(res);
}

/** Thrown when the admin cancels an upload, so the screen can stay quiet instead of showing a failure. */
export class UploadCancelledError extends Error {
  constructor() {
    super('The upload was cancelled.');
    this.name = 'UploadCancelledError';
  }
}

export interface UploadOptions {
  /** Called with a whole percent (0 to 100) while the file is being sent. */
  onProgress?: (percent: number) => void;
  /** Aborting this stops the upload. */
  signal?: AbortSignal;
}

/** What an upload answer holds, as far as the upload cares: the error text or the saved video. Anything unreadable counts as neither. */
function readUploadReply(text: string): { error: string | undefined; video: KioskIdleVideo | null } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { error: undefined, video: null };
  }
  if (typeof parsed !== 'object' || parsed === null) return { error: undefined, video: null };
  const record = parsed as { error?: unknown; kioskIdleVideo?: unknown };
  return {
    error: typeof record.error === 'string' ? record.error : undefined,
    video: typeof record.kioskIdleVideo === 'object' && record.kioskIdleVideo !== null ? (record.kioskIdleVideo as KioskIdleVideo) : null,
  };
}

// An XMLHttpRequest is used instead of fetch because it can report how much of the file has been sent, which fetch cannot.
export function uploadKioskIdleVideo(file: File, options: UploadOptions = {}): Promise<KioskIdleVideo> {
  const { onProgress, signal } = options;
  return new Promise<KioskIdleVideo>((resolve, reject) => {
    if (signal?.aborted === true) {
      reject(new UploadCancelledError());
      return;
    }

    const request = new XMLHttpRequest();
    request.open('POST', VIDEO_URL);

    request.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) onProgress?.(Math.round((event.loaded / event.total) * 100));
    };
    request.onload = () => {
      const reply = readUploadReply(request.responseText);
      if (request.status === 401) {
        window.location.href = '/login';
        reject(new Error('Unauthenticated'));
        return;
      }
      if (request.status >= 200 && request.status < 300) {
        if (reply.video === null) reject(new Error('The server did not send the video back. Reload the page to see what is saved.'));
        else resolve(reply.video);
        return;
      }
      reject(new Error(describeUploadFailure(request.status, reply.error)));
    };
    request.onerror = () => reject(new Error(describeUploadFailure(0, undefined)));
    request.onabort = () => reject(new UploadCancelledError());
    signal?.addEventListener('abort', () => request.abort(), { once: true });

    const form = new FormData();
    form.append('video', file);
    request.send(form);
  });
}
