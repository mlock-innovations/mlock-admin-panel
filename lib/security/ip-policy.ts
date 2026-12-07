export interface HeaderReader {
  get(name: string): string | null;
}

export const PROXY_SECRET_HEADER = 'x-mlock-proxy-secret';

/**
 * Where the visitor's real address comes from.
 * 'cloudflare' (default): the proxy secret plus cf-connecting-ip.
 * 'vercel': the panel is served directly by Vercel, which overwrites X-Forwarded-For with the real address.
 */
export type ClientIpSource = 'cloudflare' | 'vercel';

export interface IpPolicyInput {
  isProduction: boolean;
  allowlistRaw: string | undefined;
  proxySecret: string | undefined;
  headers: HeaderReader;
  /** Leave out to keep the Cloudflare behaviour. */
  clientIpSource?: ClientIpSource;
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
 * ONLY safe when the app is served by Vercel: Vercel overwrites X-Forwarded-For with the visitor's real
 * address, so a caller cannot fake it. Anywhere else this header can be forged, so never use the 'vercel'
 * setting off Vercel.
 */
function vercelClientIp(headers: HeaderReader): string | undefined {
  return headers.get('x-forwarded-for')?.split(',')[0]?.trim() || undefined;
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

  if (input.clientIpSource === 'vercel') {
    if (wildcard) return ALLOWED;
    const vercelIp = vercelClientIp(input.headers);
    return vercelIp && entries.includes(vercelIp)
      ? ALLOWED
      : { allowed: false, status: 403, reason: 'ip_not_allowed' };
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
