import { backendFetch } from '@/lib/backend-fetch';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const COOKIE_NAME = 'mlock_admin_token';
const ADMIN_API_URL = process.env.NEXT_PUBLIC_ADMIN_API_URL ?? 'http://localhost:3010';

/**
 * Ends the admin's session on the backend (so a copied token stops working) and
 * always clears the cookie, even when the backend cannot be reached - a backend
 * outage must never leave someone unable to log out of this browser.
 */
export async function POST(): Promise<NextResponse> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  let sessionRevoked = false;
  if (token) {
    try {
      const upstream = await backendFetch(`${ADMIN_API_URL}/admin-panel/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      sessionRevoked = upstream.ok;
    } catch (err) {
      console.error('Admin logout: could not reach the backend to revoke the session', err);
    }
  }

  const response = NextResponse.json({ success: true, sessionRevoked });
  response.cookies.delete(COOKIE_NAME);
  return response;
}
