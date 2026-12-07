import { describe, it, expect } from 'vitest';
import { decideIpAccess } from '../../lib/security/ip-policy';

function h(values: Record<string, string> = {}): Headers {
  return new Headers(values);
}

function vercel(allowlistRaw: string, headers: Headers) {
  return decideIpAccess({
    isProduction: true,
    allowlistRaw,
    proxySecret: undefined,
    headers,
    clientIpSource: 'vercel',
  });
}

describe('decideIpAccess - production on Vercel', () => {
  it('allows a listed address without any proxy secret', () => {
    expect(vercel('1.2.3.4', h({ 'x-forwarded-for': '1.2.3.4' }))).toEqual({ allowed: true });
  });

  it('denies an address that is not listed', () => {
    expect(vercel('1.2.3.4', h({ 'x-forwarded-for': '8.8.8.8' }))).toEqual({
      allowed: false,
      status: 403,
      reason: 'ip_not_allowed',
    });
  });

  it('denies a request that carries no address at all', () => {
    expect(vercel('1.2.3.4', h())).toEqual({ allowed: false, status: 403, reason: 'ip_not_allowed' });
  });

  it('counts only the first address, so a caller cannot add a trusted one behind their own', () => {
    expect(vercel('1.2.3.4', h({ 'x-forwarded-for': '9.9.9.9, 1.2.3.4' }))).toEqual({
      allowed: false,
      status: 403,
      reason: 'ip_not_allowed',
    });
  });

  it('ignores the Cloudflare header, so it cannot be used to get in', () => {
    expect(vercel('1.2.3.4', h({ 'x-forwarded-for': '8.8.8.8', 'cf-connecting-ip': '1.2.3.4' }))).toEqual({
      allowed: false,
      status: 403,
      reason: 'ip_not_allowed',
    });
  });

  it('allows everyone through when the list is a wildcard', () => {
    expect(vercel('*', h({ 'x-forwarded-for': '8.8.8.8' }))).toEqual({ allowed: true });
  });

  it('still fails closed with 503 when no list is configured', () => {
    expect(vercel('', h({ 'x-forwarded-for': '1.2.3.4' }))).toEqual({
      allowed: false,
      status: 503,
      reason: 'allowlist_not_configured',
    });
  });
});

describe('decideIpAccess - Cloudflare behaviour is unchanged', () => {
  it('still needs the proxy secret when the source is left out', () => {
    expect(
      decideIpAccess({ isProduction: true, allowlistRaw: '1.2.3.4', proxySecret: undefined, headers: h() }),
    ).toEqual({ allowed: false, status: 503, reason: 'proxy_secret_not_configured' });
  });

  it('still needs the proxy secret when the source is cloudflare', () => {
    expect(
      decideIpAccess({
        isProduction: true,
        allowlistRaw: '1.2.3.4',
        proxySecret: undefined,
        headers: h({ 'x-forwarded-for': '1.2.3.4' }),
        clientIpSource: 'cloudflare',
      }),
    ).toEqual({ allowed: false, status: 503, reason: 'proxy_secret_not_configured' });
  });
});
