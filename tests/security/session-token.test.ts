import { describe, it, expect } from 'vitest';
import { SignJWT } from 'jose';
import { verifySessionToken } from '../../lib/security/session-token';

const SECRET = 'a-test-secret-that-is-long-enough-for-hmac-0123456789abcdef';
const KEY = new TextEncoder().encode(SECRET);

async function sign(
  claims: Record<string, unknown>,
  options: { alg?: string; key?: Uint8Array; exp?: string | number } = {},
): Promise<string> {
  return new SignJWT(claims)
    .setProtectedHeader({ alg: options.alg ?? 'HS256' })
    .setIssuedAt()
    .setExpirationTime(options.exp ?? '5m')
    .sign(options.key ?? KEY);
}

function b64url(value: string): string {
  return Buffer.from(value).toString('base64url');
}

describe('verifySessionToken', () => {
  it('accepts a valid session token', async () => {
    const token = await sign({ purpose: 'session', sub: 'admin-1' });
    const result = await verifySessionToken(token, SECRET);
    expect(result.ok).toBe(true);
  });

  it('rejects an MFA-pending token even though the signature is valid', async () => {
    const token = await sign({ purpose: 'mfa_pending', sub: 'admin-1' });
    expect(await verifySessionToken(token, SECRET)).toEqual({ ok: false, reason: 'wrong_purpose' });
  });

  it('rejects a token with no purpose', async () => {
    const token = await sign({ sub: 'admin-1' });
    expect(await verifySessionToken(token, SECRET)).toEqual({ ok: false, reason: 'wrong_purpose' });
  });

  it('rejects a token signed with another secret', async () => {
    const token = await sign({ purpose: 'session' }, { key: new TextEncoder().encode('another-secret-0123456789-0123456789-0123') });
    expect(await verifySessionToken(token, SECRET)).toEqual({ ok: false, reason: 'invalid' });
  });

  it('rejects an expired token', async () => {
    const token = await sign({ purpose: 'session' }, { exp: Math.floor(Date.now() / 1000) - 60 });
    expect(await verifySessionToken(token, SECRET)).toEqual({ ok: false, reason: 'invalid' });
  });

  it('rejects a token signed with a different HMAC algorithm', async () => {
    const token = await sign({ purpose: 'session' }, { alg: 'HS512' });
    expect(await verifySessionToken(token, SECRET)).toEqual({ ok: false, reason: 'invalid' });
  });

  it('rejects an unsigned alg=none token', async () => {
    const token = `${b64url(JSON.stringify({ alg: 'none', typ: 'JWT' }))}.${b64url(JSON.stringify({ purpose: 'session' }))}.`;
    expect(await verifySessionToken(token, SECRET)).toEqual({ ok: false, reason: 'invalid' });
  });

  it('rejects garbage', async () => {
    expect(await verifySessionToken('not-a-token', SECRET)).toEqual({ ok: false, reason: 'invalid' });
  });
});
