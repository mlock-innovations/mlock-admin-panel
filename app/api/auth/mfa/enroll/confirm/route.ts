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

    const confirmRes = await backendFetch(`${ADMIN_API_URL}/admin-panel/auth/mfa/enroll/confirm`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${preAuthToken}`,
      },
      body: JSON.stringify({ code }),
    });

    const confirmData = await confirmRes.json();

    if (!confirmRes.ok) {
      return NextResponse.json({ error: confirmData.error?.message ?? 'Invalid code' }, { status: confirmRes.status });
    }

    const backupCodes = confirmData.data?.backupCodes ?? [];

    // Enrollment activated MFA, but confirmEnrollment doesn't itself issue
    // a session - immediately chain a real verify with the same still-valid
    // pre-auth token and the same already-correct code, so the admin isn't
    // asked to type the code twice.
    const verifyRes = await backendFetch(`${ADMIN_API_URL}/admin-panel/auth/mfa/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${preAuthToken}`,
      },
      body: JSON.stringify({ code }),
    });

    const verifyData = await verifyRes.json();

    if (!verifyRes.ok || !verifyData.data?.token) {
      // Enrollment DID succeed even though this final step failed - tell
      // the admin to log in again normally rather than claiming enrollment
      // itself failed.
      return NextResponse.json(
        { success: true, sessionStarted: false, message: 'MFA enrolled successfully, but starting your session failed - please log in again', backupCodes },
        { status: 200 },
      );
    }

    const response = NextResponse.json({ success: true, sessionStarted: true, backupCodes });
    response.cookies.set(SESSION_COOKIE_NAME, verifyData.data.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 60 * 60 * 8,
      path: '/',
    });
    response.cookies.delete(MFA_PENDING_COOKIE_NAME);
    return response;
  } catch (err) {
    console.error('MFA enroll confirm route error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
