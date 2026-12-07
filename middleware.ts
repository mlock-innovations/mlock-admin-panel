import { NextRequest, NextResponse } from 'next/server';
import { decideIpAccess } from './lib/security/ip-policy';
import { checkOrigin, getAllowedOrigins } from './lib/security/origin-policy';
import { verifySessionToken } from './lib/security/session-token';

const COOKIE_NAME = 'mlock_admin_token';
const LOGIN_PATH = '/login';
const ACCEPT_INVITE_PATH = '/accept-invite';

function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}

function logBlocked(reason: string, request: NextRequest): void {
  console.warn(
    JSON.stringify({
      event: 'admin_panel_request_blocked',
      reason,
      method: request.method,
      path: request.nextUrl.pathname,
    }),
  );
}

function redirectToLogin(request: NextRequest, clearCookie: boolean): NextResponse {
  const loginUrl = new URL(LOGIN_PATH, request.url);
  loginUrl.searchParams.set('redirect', request.nextUrl.pathname);
  const response = NextResponse.redirect(loginUrl);
  if (clearCookie) response.cookies.delete(COOKIE_NAME);
  return response;
}

export async function middleware(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;

  // Static assets never need IP or auth gating.
  if (pathname.startsWith('/_next') || pathname.startsWith('/favicon')) {
    return NextResponse.next();
  }

  // Step 1 - who may reach the panel at all. Applies to EVERY request,
  // including the login page and the login/MFA API routes.
  const ipDecision = decideIpAccess({
    isProduction: isProduction(),
    allowlistRaw: process.env.ADMIN_IP_ALLOWLIST,
    proxySecret: process.env.ADMIN_PROXY_SECRET,
    clientIpSource: process.env.ADMIN_CLIENT_IP_SOURCE === 'vercel' ? 'vercel' : 'cloudflare',
    headers: request.headers,
  });
  if (!ipDecision.allowed) {
    logBlocked(ipDecision.reason, request);
    return new NextResponse(ipDecision.status === 503 ? 'Service unavailable' : 'Access denied', {
      status: ipDecision.status,
    });
  }

  // Step 2 - state-changing requests must come from the panel's own origin.
  const originDecision = checkOrigin({
    method: request.method,
    originHeader: request.headers.get('origin'),
    secFetchSite: request.headers.get('sec-fetch-site'),
    allowedOrigins: getAllowedOrigins({
      isProduction: isProduction(),
      configured: process.env.ADMIN_PANEL_ORIGIN,
      requestOrigin: request.nextUrl.origin,
    }),
  });
  if (!originDecision.allowed) {
    logBlocked(originDecision.reason, request);
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  // Step 3 - pages and routes that work without a session yet.
  if (pathname === LOGIN_PATH || pathname === ACCEPT_INVITE_PATH || pathname.startsWith('/api/auth/')) {
    return NextResponse.next();
  }

  // Step 4 - everything else needs a real session token.
  const secret = process.env.ADMIN_JWT_SECRET;
  if (!secret) {
    logBlocked('jwt_secret_not_configured', request);
    return new NextResponse('Service unavailable', { status: 503 });
  }

  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (!token) {
    return redirectToLogin(request, false);
  }

  const result = await verifySessionToken(token, secret);
  if (result.ok) {
    return NextResponse.next();
  }
  return redirectToLogin(request, true);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
