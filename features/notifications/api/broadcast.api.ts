import { extractApiError } from '../lib/api-error';
import type { BroadcastRequest } from '../lib/broadcast-form';
import {
  parsePreviewResponse,
  parseSendResponse,
  type BroadcastResult,
} from '../lib/broadcast-result';

const BROADCAST_URL = '/api/admin/notifications/broadcast';
const PREVIEW_URL = '/api/admin/notifications/broadcast/preview';

// An error from the broadcast API with the server's real message, its error
// code (for example FORBIDDEN) and the HTTP status. Status 0 means the request
// never reached the server.
export class BroadcastApiError extends Error {
  readonly code: string | null;
  readonly status: number;

  constructor(message: string, code: string | null, status: number) {
    super(message);
    this.name = 'BroadcastApiError';
    this.code = code;
    this.status = status;
  }
}

async function post(url: string, payload: BroadcastRequest, fallback: string): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new BroadcastApiError('Could not reach the server. Check your connection and try again.', 'NETWORK', 0);
  }

  if (res.status === 401) {
    window.location.href = '/login';
    throw new BroadcastApiError('Your session has expired. Sign in again.', 'UNAUTHENTICATED', 401);
  }

  const body: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const { message, code } = extractApiError(body, fallback);
    throw new BroadcastApiError(message, code, res.status);
  }
  return body;
}

// Asks the server how many devices (push) or email addresses (email) this
// broadcast would reach. Nothing is sent.
export async function previewBroadcast(payload: BroadcastRequest): Promise<number> {
  const body = await post(PREVIEW_URL, payload, 'Could not work out who this would reach.');
  const recipients = parsePreviewResponse(body);
  if (recipients === null) {
    throw new BroadcastApiError('The server sent an unexpected response. Try again.', 'BAD_RESPONSE', 200);
  }
  return recipients;
}

// Sends the broadcast and returns what the server reports: how many it found,
// how many it handed to the push/email service, and how many failed.
export async function sendBroadcast(payload: BroadcastRequest): Promise<BroadcastResult> {
  const body = await post(BROADCAST_URL, payload, 'Could not send the broadcast.');
  const result = parseSendResponse(body);
  if (result === null) {
    throw new BroadcastApiError(
      'The server sent an unexpected response. The broadcast may have been sent, so check the history before trying again.',
      'BAD_RESPONSE',
      200,
    );
  }
  return result;
}
