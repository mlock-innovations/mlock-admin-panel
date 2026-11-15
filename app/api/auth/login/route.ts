import { backendFetch } from '@/lib/backend-fetch';
import { NextRequest, NextResponse } from 'next/server';

const MFA_PENDING_COOKIE_NAME = 'mlock_admin_mfa_pending';
const MFA_PENDING_MAX_AGE = 5 * 60; // matches backend's 5-minute pre-auth token expiry
const ADMIN_API_URL = process.env.NEXT_PUBLIC_ADMIN_API_URL ?? 'http://localhost:3010';

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    const upstream = await backendFetch(`${ADMIN_API_URL}/admin-panel/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    const data = await upstream.json();

    if (!upstream.ok) {
      return NextResponse.json(
        { error: data.error?.message ?? 'Invalid credentials' },
        { status: upstream.status },
      );
    }

    // loginAdmin always returns a pre-auth token, never a session token
    // directly - a correct password alone must never be enough. The
    // pre-auth token is held only in a short-lived httpOnly cookie, never
    // exposed to this page's own JS, so an XSS bug here cannot steal it
    // and complete MFA on its own.
    const { enrolled, preAuthToken } = data.data;
    const response = NextResponse.json({ success: true, mfaRequired: true, enrolled });
    response.cookies.set(MFA_PENDING_COOKIE_NAME, preAuthToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: MFA_PENDING_MAX_AGE,
      path: '/',
    });
    return response;
  } catch (err) {
    console.error('Login route error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
