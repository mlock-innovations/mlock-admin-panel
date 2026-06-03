import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

const COOKIE_NAME = 'mlock_admin_token';
const LOGIN_PATH = '/login';

function getSecret(): Uint8Array {
  const secret = process.env.ADMIN_JWT_SECRET;
  if (!secret) throw new Error('ADMIN_JWT_SECRET not set');
  return new TextEncoder().encode(secret);
}

function getAllowedIPs(): string[] {
  const raw = process.env.ADMIN_IP_ALLOWLIST ?? '';
  return raw.split(',').map((ip) => ip.trim()).filter(Boolean);
}

function getClientIP(request: NextRequest): string {
  return (
    request.headers.get('cf-connecting-ip') ??
    request.headers.get('x-real-ip') ??
    request.headers.get('x-forwarded-for')?.split(',')[0].trim() ??
    '127.0.0.1'
  );
}

export async function middleware(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;

  // Always allow login page, auth API routes, and static assets
  if (
    pathname === LOGIN_PATH ||
    pathname.startsWith('/api/auth/') ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon')
  ) {
    return NextResponse.next();
  }

  // Step 1 — IP allowlist check
  const allowedIPs = getAllowedIPs();
  const clientIP = getClientIP(request);

  if (allowedIPs.length > 0 && !allowedIPs.includes(clientIP)) {
    return new NextResponse('Access denied', { status: 403 });
  }

  // Step 2 — JWT cookie check
  const token = request.cookies.get(COOKIE_NAME)?.value;

  if (!token) {
    const loginUrl = new URL(LOGIN_PATH, request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  try {
    await jwtVerify(token, getSecret());
    return NextResponse.next();
  } catch {
    const loginUrl = new URL(LOGIN_PATH, request.url);
    loginUrl.searchParams.set('redirect', pathname);
    const response = NextResponse.redirect(loginUrl);
    response.cookies.delete(COOKIE_NAME);
    return response;
  }
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
