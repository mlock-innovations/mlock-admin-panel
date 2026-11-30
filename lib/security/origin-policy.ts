const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export type OriginDecision = { allowed: true } | { allowed: false; reason: string };

export interface AllowedOriginsInput {
  isProduction: boolean;
  configured: string | undefined;
  requestOrigin: string;
}

/**
 * The panel's own address(es). Production must configure ADMIN_PANEL_ORIGIN;
 * if it is missing the list is empty and every state-changing request is denied.
 */
export function getAllowedOrigins(input: AllowedOriginsInput): string[] {
  const configured = (input.configured ?? '')
    .split(',')
    .map((entry) => entry.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  if (configured.length > 0) return configured;
  return input.isProduction ? [] : [input.requestOrigin];
}

export interface OriginCheckInput {
  method: string;
  originHeader: string | null;
  secFetchSite: string | null;
  allowedOrigins: string[];
}

/**
 * CSRF defence: a state-changing request (POST/PUT/PATCH/DELETE) must come from
 * the panel's own origin. Browsers always attach Origin (or Sec-Fetch-Site) to
 * such requests, so a request from another website cannot hide where it is from.
 */
export function checkOrigin(input: OriginCheckInput): OriginDecision {
  if (SAFE_METHODS.has(input.method.toUpperCase())) return { allowed: true };
  if (input.allowedOrigins.length === 0) return { allowed: false, reason: 'origin_not_configured' };

  const origin = input.originHeader?.trim();
  if (origin) {
    return input.allowedOrigins.includes(origin)
      ? { allowed: true }
      : { allowed: false, reason: 'origin_not_allowed' };
  }
  if (input.secFetchSite === 'same-origin') return { allowed: true };
  return { allowed: false, reason: 'origin_missing' };
}
