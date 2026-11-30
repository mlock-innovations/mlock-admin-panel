import { backendFetch } from '@/lib/backend-fetch';
import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const SESSION_COOKIE_NAME = 'mlock_admin_token';
const MFA_PENDING_COOKIE_NAME = 'mlock_admin_mfa_pending';
const ADMIN_API_URL = process.env.NEXT_PUBLIC_ADMIN_API_URL ?? 'http://localhost:3010';

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const cookieStore = await cookies();
    const preAuthToken = cookieStore.get(MFA_PENDING_COOKIE_NAME)?.value;
    if (!preAuthToken) {
      return NextResponse.json({ error: 'MFA session expired, please log in again' }, { status: 401 });
    }

    const { code } = await request.json();
    if (!code) {
      return NextResponse.json({ error: 'Code is required' }, { status: 400 });
    }

    const upstream = await backendFetch(`${ADMIN_API_URL}/admin-panel/auth/mfa/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${preAuthToken}`,
      },
      body: JSON.stringify({ code }),
    });

    const data = await upstream.json();

    if (!upstream.ok) {
      return NextResponse.json({ error: data.error?.message ?? 'Invalid code' }, { status: upstream.status });
    }

    const token = data.data?.token;
    if (!token) {
      return NextResponse.json({ error: 'No session token received' }, { status: 500 });
    }

    const response = NextResponse.json({ success: true });
    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 60 * 60 * 8,
      path: '/',
    });
    response.cookies.delete(MFA_PENDING_COOKIE_NAME);
    return response;
  } catch (err) {
    console.error('MFA verify route error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
