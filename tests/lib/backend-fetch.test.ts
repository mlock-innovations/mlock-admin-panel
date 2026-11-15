import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  headers: {} as Record<string, string>,
  throwOutsideRequest: false,
}));

vi.mock('next/headers', () => ({
  headers: async () => {
    if (state.throwOutsideRequest) throw new Error('outside request scope');
    return { get: (name: string) => state.headers[name.toLowerCase()] ?? null };
  },
}));

import {
  CLIENT_IP_HEADER,
  CLIENT_UA_HEADER,
  FORWARD_SECRET_HEADER,
  backendFetch,
  buildForwardHeaders,
  resolveClientIp,
} from '../../lib/backend-fetch';

const SECRET = 'test-forward-secret-0123456789abcdef';
const BACKEND = 'http://localhost:3010/admin-panel/bookings/';
const fetchMock = vi.fn();

function reader(values: Record<string, string>): { get(name: string): string | null } {
  return { get: (name: string) => values[name.toLowerCase()] ?? null };
}

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockResolvedValue({ ok: true });
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('ADMIN_API_URL', 'http://localhost:3010');
  // Start every test with no secret, whatever the shell running the tests has exported. Tests that need one set it themselves.
  vi.stubEnv('PANEL_FORWARD_SECRET', '');
  state.headers = {};
  state.throwOutsideRequest = false;
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('resolveClientIp', () => {
  it('in production trusts only cf-connecting-ip', () => {
    expect(resolveClientIp(reader({ 'cf-connecting-ip': '198.51.100.9', 'x-forwarded-for': '1.1.1.1' }), true)).toBe('198.51.100.9');
  });

  it('in production ignores x-forwarded-for and x-real-ip when cf-connecting-ip is missing', () => {
    expect(resolveClientIp(reader({ 'x-forwarded-for': '1.1.1.1', 'x-real-ip': '2.2.2.2' }), true)).toBeUndefined();
  });

  it('in development falls back to x-real-ip and the first x-forwarded-for entry', () => {
    expect(resolveClientIp(reader({ 'x-real-ip': '2.2.2.2' }), false)).toBe('2.2.2.2');
    expect(resolveClientIp(reader({ 'x-forwarded-for': '3.3.3.3, 4.4.4.4' }), false)).toBe('3.3.3.3');
  });

  it('rejects anything that is not a real IP address', () => {
    expect(resolveClientIp(reader({ 'cf-connecting-ip': 'not-an-ip' }), true)).toBeUndefined();
    expect(resolveClientIp(reader({ 'cf-connecting-ip': '1.2.3.4, 5.6.7.8' }), true)).toBeUndefined();
  });
});

describe('buildForwardHeaders', () => {
  it('returns nothing when no secret is configured', () => {
    expect(buildForwardHeaders({ reader: reader({ 'cf-connecting-ip': '198.51.100.9' }), isProduction: true, secret: undefined })).toEqual({});
  });

  it('sends the secret, the address and the browser', () => {
    const out = buildForwardHeaders({
      reader: reader({ 'cf-connecting-ip': '198.51.100.9', 'user-agent': 'Chrome/130' }),
      isProduction: true,
      secret: SECRET,
    });
    expect(out).toEqual({
      [FORWARD_SECRET_HEADER]: SECRET,
      [CLIENT_IP_HEADER]: '198.51.100.9',
      [CLIENT_UA_HEADER]: 'Chrome/130',
    });
  });

  it('drops control and non-ASCII characters and cuts the browser string to 512', () => {
    const messy = buildForwardHeaders({
      reader: reader({ 'user-agent': 'Chro\nme\u00e9/1' }),
      isProduction: true,
      secret: SECRET,
    });
    expect(messy[CLIENT_UA_HEADER]).toBe('Chrome/1');
    const long = buildForwardHeaders({ reader: reader({ 'user-agent': 'B'.repeat(600) }), isProduction: true, secret: SECRET });
    expect(long[CLIENT_UA_HEADER]).toHaveLength(512);
  });
});

describe('backendFetch', () => {
  it('is an ordinary fetch (same arguments) when no secret is configured', async () => {
    const init = { headers: { Authorization: 'Bearer t' } };
    await backendFetch(BACKEND, init);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe(BACKEND);
    expect(fetchMock.mock.calls[0]?.[1]).toBe(init);
  });

  it('calls fetch with a single argument when there is no init and nothing to add', async () => {
    await backendFetch(BACKEND);
    expect(fetchMock.mock.calls[0]).toHaveLength(1);
  });

  it('adds the secret, address and browser for the backend and keeps the caller headers and other options', async () => {
    vi.stubEnv('PANEL_FORWARD_SECRET', SECRET);
    state.headers = { 'cf-connecting-ip': '198.51.100.9', 'user-agent': 'Chrome/130' };
    await backendFetch(BACKEND, { method: 'POST', body: '{}', headers: { Authorization: 'Bearer t' } });
    const [url, init] = fetchMock.mock.calls[0] as [string, { method: string; body: string; headers: Record<string, string> }];
    expect(url).toBe(BACKEND);
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{}');
    expect(init.headers['Authorization']).toBe('Bearer t');
    expect(init.headers[FORWARD_SECRET_HEADER]).toBe(SECRET);
    expect(init.headers[CLIENT_IP_HEADER]).toBe('198.51.100.9');
    expect(init.headers[CLIENT_UA_HEADER]).toBe('Chrome/130');
  });

  it('never sends the secret to another service', async () => {
    vi.stubEnv('PANEL_FORWARD_SECRET', SECRET);
    state.headers = { 'cf-connecting-ip': '198.51.100.9' };
    const init = { headers: { Accept: 'application/json' } };
    await backendFetch('http://station-search.example:4000/api/v1/amenity-types', init);
    expect(fetchMock.mock.calls[0]?.[1]).toBe(init);
  });

  it('behaves like a plain fetch outside a request', async () => {
    vi.stubEnv('PANEL_FORWARD_SECRET', SECRET);
    state.throwOutsideRequest = true;
    const init = { headers: { Authorization: 'Bearer t' } };
    await backendFetch(BACKEND, init);
    expect(fetchMock.mock.calls[0]?.[1]).toBe(init);
  });

  it('turns a Headers object into plain headers and keeps its values', async () => {
    vi.stubEnv('PANEL_FORWARD_SECRET', SECRET);
    state.headers = { 'cf-connecting-ip': '198.51.100.9' };
    await backendFetch(BACKEND, { headers: new Headers({ Authorization: 'Bearer t' }) });
    const init = fetchMock.mock.calls[0]?.[1] as { headers: Record<string, string> };
    expect(init.headers['authorization']).toBe('Bearer t');
    expect(init.headers[CLIENT_IP_HEADER]).toBe('198.51.100.9');
  });

  it('in production sends no address when only forgeable headers are present', async () => {
    vi.stubEnv('PANEL_FORWARD_SECRET', SECRET);
    vi.stubEnv('NODE_ENV', 'production');
    state.headers = { 'x-forwarded-for': '1.1.1.1', 'user-agent': 'Chrome/130' };
    await backendFetch(BACKEND, { headers: { Authorization: 'Bearer t' } });
    const init = fetchMock.mock.calls[0]?.[1] as { headers: Record<string, string> };
    expect(init.headers[CLIENT_IP_HEADER]).toBeUndefined();
    expect(init.headers[CLIENT_UA_HEADER]).toBe('Chrome/130');
  });
});
