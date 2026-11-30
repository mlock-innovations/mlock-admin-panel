import { describe, it, expect } from 'vitest';
import { checkOrigin, getAllowedOrigins } from '../../lib/security/origin-policy';

const ALLOWED = ['https://admin.example.test'];

describe('checkOrigin', () => {
  it('lets safe methods through', () => {
    expect(checkOrigin({ method: 'GET', originHeader: null, secFetchSite: null, allowedOrigins: ALLOWED }).allowed).toBe(true);
    expect(checkOrigin({ method: 'HEAD', originHeader: 'https://evil.test', secFetchSite: 'cross-site', allowedOrigins: ALLOWED }).allowed).toBe(true);
  });

  it('allows a POST from the panel own origin', () => {
    expect(checkOrigin({ method: 'POST', originHeader: 'https://admin.example.test', secFetchSite: 'same-origin', allowedOrigins: ALLOWED }).allowed).toBe(true);
  });

  it('denies a POST from another origin', () => {
    expect(checkOrigin({ method: 'POST', originHeader: 'https://evil.test', secFetchSite: 'cross-site', allowedOrigins: ALLOWED })).toEqual({ allowed: false, reason: 'origin_not_allowed' });
  });

  it('denies DELETE, PUT and PATCH from another origin', () => {
    for (const method of ['DELETE', 'PUT', 'patch']) {
      expect(checkOrigin({ method, originHeader: 'https://evil.test', secFetchSite: null, allowedOrigins: ALLOWED }).allowed).toBe(false);
    }
  });

  it('denies the literal "null" origin', () => {
    expect(checkOrigin({ method: 'POST', originHeader: 'null', secFetchSite: null, allowedOrigins: ALLOWED }).allowed).toBe(false);
  });

  it('allows a POST with no Origin only when Sec-Fetch-Site says same-origin', () => {
    expect(checkOrigin({ method: 'POST', originHeader: null, secFetchSite: 'same-origin', allowedOrigins: ALLOWED }).allowed).toBe(true);
    expect(checkOrigin({ method: 'POST', originHeader: null, secFetchSite: 'cross-site', allowedOrigins: ALLOWED }).allowed).toBe(false);
    expect(checkOrigin({ method: 'POST', originHeader: null, secFetchSite: null, allowedOrigins: ALLOWED })).toEqual({ allowed: false, reason: 'origin_missing' });
  });

  it('denies every state-changing request when no origin is configured', () => {
    expect(checkOrigin({ method: 'POST', originHeader: 'https://admin.example.test', secFetchSite: 'same-origin', allowedOrigins: [] })).toEqual({ allowed: false, reason: 'origin_not_configured' });
  });
});

describe('getAllowedOrigins', () => {
  it('uses the configured origins, trimmed, without trailing slashes', () => {
    expect(getAllowedOrigins({ isProduction: true, configured: ' https://admin.example.test/ , https://b.example.test', requestOrigin: 'http://x' })).toEqual(['https://admin.example.test', 'https://b.example.test']);
  });

  it('is empty in production when nothing is configured', () => {
    expect(getAllowedOrigins({ isProduction: true, configured: undefined, requestOrigin: 'http://localhost:3000' })).toEqual([]);
  });

  it('falls back to the request origin in development', () => {
    expect(getAllowedOrigins({ isProduction: false, configured: '', requestOrigin: 'http://localhost:3000' })).toEqual(['http://localhost:3000']);
  });
});
