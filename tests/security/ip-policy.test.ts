import { describe, it, expect } from 'vitest';
import { decideIpAccess, parseAllowlist, safeEqual, PROXY_SECRET_HEADER } from '../../lib/security/ip-policy';

const SECRET = 'proxy-secret-for-tests-0123456789';

function h(values: Record<string, string> = {}): Headers {
  return new Headers(values);
}

describe('decideIpAccess - development', () => {
  it('allows everyone when the allowlist is empty', () => {
    expect(decideIpAccess({ isProduction: false, allowlistRaw: '', proxySecret: undefined, headers: h() }).allowed).toBe(true);
  });

  it('allows localhost when no IP header is present and 127.0.0.1 is listed', () => {
    expect(decideIpAccess({ isProduction: false, allowlistRaw: '127.0.0.1', proxySecret: undefined, headers: h() }).allowed).toBe(true);
  });

  it('denies an IP that is not listed', () => {
    const d = decideIpAccess({ isProduction: false, allowlistRaw: '127.0.0.1', proxySecret: undefined, headers: h({ 'x-real-ip': '8.8.8.8' }) });
    expect(d).toEqual({ allowed: false, status: 403, reason: 'ip_not_allowed' });
  });
});

describe('decideIpAccess - production (fails closed)', () => {
  it('denies with 503 when the allowlist is empty', () => {
    const d = decideIpAccess({ isProduction: true, allowlistRaw: '', proxySecret: SECRET, headers: h({ [PROXY_SECRET_HEADER]: SECRET }) });
    expect(d).toEqual({ allowed: false, status: 503, reason: 'allowlist_not_configured' });
  });

  it('denies with 503 when the proxy secret is not configured', () => {
    const d = decideIpAccess({ isProduction: true, allowlistRaw: '1.2.3.4', proxySecret: undefined, headers: h({ 'cf-connecting-ip': '1.2.3.4' }) });
    expect(d).toEqual({ allowed: false, status: 503, reason: 'proxy_secret_not_configured' });
  });

  it('denies a request without the proxy secret header', () => {
    const d = decideIpAccess({ isProduction: true, allowlistRaw: '1.2.3.4', proxySecret: SECRET, headers: h({ 'cf-connecting-ip': '1.2.3.4' }) });
    expect(d).toEqual({ allowed: false, status: 403, reason: 'proxy_secret_mismatch' });
  });

  it('denies a wrong proxy secret even from an allowed IP', () => {
    const d = decideIpAccess({ isProduction: true, allowlistRaw: '1.2.3.4', proxySecret: SECRET, headers: h({ [PROXY_SECRET_HEADER]: 'wrong', 'cf-connecting-ip': '1.2.3.4' }) });
    expect(d.allowed).toBe(false);
  });

  it('allows the right secret with an allowed Cloudflare IP', () => {
    const d = decideIpAccess({ isProduction: true, allowlistRaw: '1.2.3.4, 5.6.7.8', proxySecret: SECRET, headers: h({ [PROXY_SECRET_HEADER]: SECRET, 'cf-connecting-ip': '5.6.7.8' }) });
    expect(d.allowed).toBe(true);
  });

  it('denies the right secret with an IP that is not listed', () => {
    const d = decideIpAccess({ isProduction: true, allowlistRaw: '1.2.3.4', proxySecret: SECRET, headers: h({ [PROXY_SECRET_HEADER]: SECRET, 'cf-connecting-ip': '9.9.9.9' }) });
    expect(d).toEqual({ allowed: false, status: 403, reason: 'ip_not_allowed' });
  });

  it('ignores faked x-real-ip and x-forwarded-for headers', () => {
    const d = decideIpAccess({
      isProduction: true,
      allowlistRaw: '1.2.3.4',
      proxySecret: SECRET,
      headers: h({ [PROXY_SECRET_HEADER]: SECRET, 'x-real-ip': '1.2.3.4', 'x-forwarded-for': '1.2.3.4' }),
    });
    expect(d.allowed).toBe(false);
  });

  it('denies when the Cloudflare IP header is missing', () => {
    const d = decideIpAccess({ isProduction: true, allowlistRaw: '1.2.3.4', proxySecret: SECRET, headers: h({ [PROXY_SECRET_HEADER]: SECRET }) });
    expect(d.allowed).toBe(false);
  });

  it('wildcard still requires the proxy secret', () => {
    expect(decideIpAccess({ isProduction: true, allowlistRaw: '*', proxySecret: SECRET, headers: h() }).allowed).toBe(false);
    expect(decideIpAccess({ isProduction: true, allowlistRaw: '*', proxySecret: SECRET, headers: h({ [PROXY_SECRET_HEADER]: SECRET }) }).allowed).toBe(true);
  });
});

describe('helpers', () => {
  it('parseAllowlist trims entries and drops empties', () => {
    expect(parseAllowlist(' 1.1.1.1 , ,2.2.2.2,')).toEqual(['1.1.1.1', '2.2.2.2']);
    expect(parseAllowlist(undefined)).toEqual([]);
  });

  it('safeEqual compares full strings', () => {
    expect(safeEqual('abc', 'abc')).toBe(true);
    expect(safeEqual('abc', 'abd')).toBe(false);
    expect(safeEqual('abc', 'abcd')).toBe(false);
    expect(safeEqual('', 'a')).toBe(false);
  });
});
