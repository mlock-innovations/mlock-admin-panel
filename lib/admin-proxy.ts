import { backendFetch } from './backend-fetch';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

export const COOKIE_NAME = 'mlock_admin_token';
const REQUEST_TIMEOUT_MS = 15_000;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Ids from the URL go into the backend path, so only real UUIDs are allowed (blocks "../" tricks). */
export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

function backendBaseUrl(): string {
  const raw = process.env['ADMIN_API_URL'] ?? process.env['NEXT_PUBLIC_ADMIN_API_URL'] ?? 'http://localhost:3010';
  return raw.replace(/\/+$/, '');
}

export function errorResponse(message: string, status: number): NextResponse {
  return NextResponse.json({ error: message }, { status, headers: { 'Cache-Control': 'no-store' } });
}

function extractMessage(body: Record<string, unknown> | undefined): string | undefined {
  if (!body) return undefined;
  const message = body['message'];
  if (typeof message === 'string') return message;
  const error = body['error'];
  if (typeof error === 'string') return error;
  if (isRecord(error) && typeof error['message'] === 'string') return error['message'];
  return undefined;
}

interface ForwardOptions {
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** Default true: needs the admin session cookie. Only the public accept-invite route sets false. */
  authenticated?: boolean;
}

/**
 * Sends one request to the backend and turns the answer into a clean panel response.
 * - Without a session cookie (when one is needed) it answers 401 and never calls the backend.
 * - Backend down, too slow, or answering with something that is not JSON becomes a clear error.
 * - Success returns the backend's `data` part; failure returns { error: message } with the same status.
 */
export async function forwardToBackend(path: string, options: ForwardOptions): Promise<NextResponse> {
  const authenticated = options.authenticated ?? true;
  let token: string | undefined;
  if (authenticated) {
    const store = await cookies();
    token = store.get(COOKIE_NAME)?.value;
    if (!token) return errorResponse('Unauthenticated', 401);
  }

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers['Authorization'] = `Bearer ${token}`;

  let res: Response;
  try {
    const init: RequestInit = {
      method: options.method,
      headers,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      cache: 'no-store',
    };
    if (options.body !== undefined) init.body = JSON.stringify(options.body);
    res = await backendFetch(`${backendBaseUrl()}${path}`, init);
  } catch {
    return errorResponse('The server could not be reached. Please try again.', 502);
  }

  const text = await res.text().catch(() => '');
  let parsed: unknown;
  try {
    parsed = text ? JSON.parse(text) : undefined;
  } catch {
    parsed = undefined;
  }
  const body = isRecord(parsed) ? parsed : undefined;

  if (!res.ok) {
    return errorResponse(extractMessage(body) ?? 'Request failed', res.status);
  }
  if (!body) {
    return errorResponse('The server sent an unexpected response.', 502);
  }
  const payload = body['data'] !== undefined ? body['data'] : body;
  return NextResponse.json(payload, { status: res.status, headers: { 'Cache-Control': 'no-store' } });
}
