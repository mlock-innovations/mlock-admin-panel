import { headers as nextHeaders } from 'next/headers';
import { isIP } from 'node:net';

export const FORWARD_SECRET_HEADER = 'x-mlock-forward-secret';
export const CLIENT_IP_HEADER = 'x-mlock-client-ip';
export const CLIENT_UA_HEADER = 'x-mlock-client-ua';

const MAX_UA_LENGTH = 512;
const MAX_IP_LENGTH = 45;

export interface HeaderReader {
  get(name: string): string | null;
}

/**
 * The visitor's real address. Production trusts ONLY cf-connecting-ip (the same
 * rule as the IP allowlist); the other headers are fakeable by a caller.
 * Development also accepts x-real-ip / x-forwarded-for so local testing works.
 */
export function resolveClientIp(reader: HeaderReader, isProduction: boolean): string | undefined {
  const candidate = isProduction
    ? reader.get('cf-connecting-ip')
    : (reader.get('cf-connecting-ip') ?? reader.get('x-real-ip') ?? reader.get('x-forwarded-for')?.split(',')[0]);
  const ip = candidate?.trim();
  return ip && ip.length <= MAX_IP_LENGTH && isIP(ip) !== 0 ? ip : undefined;
}

/** Keeps only printable ASCII (header values must be safe to send). */
function cleanUserAgent(raw: string | null): string | undefined {
  if (!raw) return undefined;
  let out = '';
  for (const ch of raw) {
    const code = ch.charCodeAt(0);
    if (code >= 32 && code <= 126) out += ch;
  }
  const trimmed = out.slice(0, MAX_UA_LENGTH).trim();
  return trimmed || undefined;
}

export interface ForwardInput {
  reader: HeaderReader;
  isProduction: boolean;
  secret: string | undefined;
}

/** The extra headers that tell the backend who the real visitor is. Empty when no secret is configured. */
export function buildForwardHeaders(input: ForwardInput): Record<string, string> {
  if (!input.secret) return {};
  const out: Record<string, string> = { [FORWARD_SECRET_HEADER]: input.secret };
  const ip = resolveClientIp(input.reader, input.isProduction);
  if (ip) out[CLIENT_IP_HEADER] = ip;
  const ua = cleanUserAgent(input.reader.get('user-agent'));
  if (ua) out[CLIENT_UA_HEADER] = ua;
  return out;
}

function backendOrigins(): Set<string> {
  const origins = new Set<string>();
  const candidates = [process.env['ADMIN_API_URL'], process.env['NEXT_PUBLIC_ADMIN_API_URL'], 'http://localhost:3010'];
  for (const candidate of candidates) {
    if (!candidate) continue;
    try {
      origins.add(new URL(candidate).origin);
    } catch {
      // A malformed value is simply not a backend address.
    }
  }
  return origins;
}

/** The secret must only ever travel to our own backend, never to another service. */
function isBackendUrl(url: string): boolean {
  try {
    return backendOrigins().has(new URL(url).origin);
  } catch {
    return false;
  }
}

function toPlainHeaders(source: HeadersInit | undefined): Record<string, string> {
  if (!source) return {};
  if (source instanceof Headers) {
    const out: Record<string, string> = {};
    source.forEach((value, key) => {
      out[key] = value;
    });
    return out;
  }
  if (Array.isArray(source)) return Object.fromEntries(source);
  return { ...(source as Record<string, string>) };
}

async function forwardHeadersFor(url: string): Promise<Record<string, string>> {
  const secret = process.env['PANEL_FORWARD_SECRET'];
  if (!secret) return {};
  if (!isBackendUrl(url)) return {};
  try {
    const reader = await nextHeaders();
    return buildForwardHeaders({ reader, isProduction: process.env['NODE_ENV'] === 'production', secret });
  } catch {
    // Not inside a request (for example a unit test): behave exactly like a plain fetch.
    return {};
  }
}

/**
 * Drop-in replacement for fetch() when calling the MLock backend from a panel
 * route. It adds the visitor's real address and browser (plus the shared
 * secret) so the backend's audit log and lockouts see the person, not the
 * panel's own server. With no secret configured it is an ordinary fetch.
 */
export async function backendFetch(input: string, init?: RequestInit): Promise<Response> {
  const extra = await forwardHeadersFor(input);
  if (Object.keys(extra).length === 0) {
    return init === undefined ? fetch(input) : fetch(input, init);
  }
  return fetch(input, { ...init, headers: { ...toPlainHeaders(init?.headers), ...extra } });
}
