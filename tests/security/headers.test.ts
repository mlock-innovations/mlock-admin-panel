import { afterEach, describe, expect, it, vi } from 'vitest';
import nextConfig from '../../next.config';

async function loadRule(nodeEnv: string): Promise<{ source: string; headers: Record<string, string> }> {
  vi.stubEnv('NODE_ENV', nodeEnv);
  const headersFn = nextConfig.headers;
  if (!headersFn) throw new Error('next.config.ts has no headers()');
  const rules = await headersFn();
  const rule = rules[0];
  if (!rule) throw new Error('no header rule returned');
  const headers: Record<string, string> = {};
  for (const h of rule.headers) headers[h.key] = h.value;
  return { source: rule.source, headers };
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('security headers', () => {
  it('production sends the full set including HSTS and a strict CSP', async () => {
    const { headers } = await loadRule('production');
    expect(headers['X-Frame-Options']).toBe('DENY');
    expect(headers['X-Content-Type-Options']).toBe('nosniff');
    expect(headers['Referrer-Policy']).toBe('no-referrer');
    expect(headers['Cache-Control']).toBe('no-store');
    expect(headers['Strict-Transport-Security']).toContain('max-age=31536000');
    const csp = headers['Content-Security-Policy'] ?? '';
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).not.toContain('unsafe-eval');
    expect(csp).not.toContain('ws:');
  });

  it('development allows what the dev server needs but never HSTS', async () => {
    const { headers } = await loadRule('development');
    expect(headers['Strict-Transport-Security']).toBeUndefined();
    expect(headers['Content-Security-Policy']).toContain("'unsafe-eval'");
    expect(headers['X-Frame-Options']).toBe('DENY');
  });

  it('leaves Next static assets out of the no-store rule and hides X-Powered-By', async () => {
    const { source } = await loadRule('production');
    expect(source).toContain('_next/static');
    expect(nextConfig.poweredByHeader).toBe(false);
  });
});
