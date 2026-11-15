import { backendFetch } from '@/lib/backend-fetch';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const MFA_PENDING_COOKIE_NAME = 'mlock_admin_mfa_pending';
const ADMIN_API_URL = process.env.NEXT_PUBLIC_ADMIN_API_URL ?? 'http://localhost:3010';

export async function POST(): Promise<NextResponse> {
  try {
    const cookieStore = await cookies();
    const preAuthToken = cookieStore.get(MFA_PENDING_COOKIE_NAME)?.value;
    if (!preAuthToken) {
      return NextResponse.json({ error: 'MFA session expired, please log in again' }, { status: 401 });
    }

    const upstream = await backendFetch(`${ADMIN_API_URL}/admin-panel/auth/mfa/enroll`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${preAuthToken}` },
    });

    const data = await upstream.json();

    if (!upstream.ok) {
      return NextResponse.json({ error: data.error?.message ?? 'Could not start MFA enrollment' }, { status: upstream.status });
    }

    // secret + otpauthUri are shown to the admin once, to set up their
    // authenticator app - this is the one legitimate point where MFA
    // secret material reaches the browser at all.
    return NextResponse.json({ success: true, data: data.data });
  } catch (err) {
    console.error('MFA enroll route error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
