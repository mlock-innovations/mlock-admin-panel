export interface HeaderReader {
  get(name: string): string | null;
}

export const PROXY_SECRET_HEADER = 'x-mlock-proxy-secret';

export interface IpPolicyInput {
  isProduction: boolean;
  allowlistRaw: string | undefined;
  proxySecret: string | undefined;
  headers: HeaderReader;
}

export type IpDecision =
  | { allowed: true }
  | { allowed: false; status: 403 | 503; reason: string };

const ALLOWED: IpDecision = { allowed: true };

export function parseAllowlist(raw: string | undefined): string[] {
  return (raw ?? '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
}

/** Compares two strings without stopping at the first difference. */
export function safeEqual(a: string, b: string): boolean {
  const length = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < length; i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

function developmentClientIp(headers: HeaderReader): string {
  return (
    headers.get('cf-connecting-ip') ??
    headers.get('x-real-ip') ??
    headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    '127.0.0.1'
  );
}

/**
 * Decides whether a request may reach the admin panel at all.
 *
 * Development: unchanged behaviour (empty allowlist allows everyone).
 * Production: fails closed. The allowlist and the proxy secret must both be
 * configured, the request must carry the secret that only Cloudflare adds, and
 * the client IP is read ONLY from cf-connecting-ip, never from headers a caller
 * could fake.
 */
export function decideIpAccess(input: IpPolicyInput): IpDecision {
  const entries = parseAllowlist(input.allowlistRaw);
  const wildcard = entries.includes('*');

  if (!input.isProduction) {
    if (entries.length === 0 || wildcard) return ALLOWED;
    const ip = developmentClientIp(input.headers);
    return entries.includes(ip) ? ALLOWED : { allowed: false, status: 403, reason: 'ip_not_allowed' };
  }

  if (entries.length === 0) {
    return { allowed: false, status: 503, reason: 'allowlist_not_configured' };
  }
  if (!input.proxySecret) {
    return { allowed: false, status: 503, reason: 'proxy_secret_not_configured' };
  }

  const presented = input.headers.get(PROXY_SECRET_HEADER);
  if (!presented || !safeEqual(presented, input.proxySecret)) {
    return { allowed: false, status: 403, reason: 'proxy_secret_mismatch' };
  }

  if (wildcard) return ALLOWED;

  const ip = input.headers.get('cf-connecting-ip')?.trim();
  if (!ip || !entries.includes(ip)) {
    return { allowed: false, status: 403, reason: 'ip_not_allowed' };
  }
  return ALLOWED;
}
