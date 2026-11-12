import { jwtVerify } from 'jose';
import type { JWTPayload } from 'jose';

export type SessionTokenResult =
  | { ok: true; payload: JWTPayload }
  | { ok: false; reason: 'invalid' | 'wrong_purpose' };

/**
 * Accepts only a validly signed, unexpired HS256 token whose purpose is
 * 'session'. The short-lived "password done, MFA pending" token has the same
 * signature but a different purpose, so it must never open a panel page.
 */
export async function verifySessionToken(token: string, secret: string): Promise<SessionTokenResult> {
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret), {
      algorithms: ['HS256'],
    });
    if (payload['purpose'] !== 'session') {
      return { ok: false, reason: 'wrong_purpose' };
    }
    return { ok: true, payload };
  } catch {
    return { ok: false, reason: 'invalid' };
  }
}
