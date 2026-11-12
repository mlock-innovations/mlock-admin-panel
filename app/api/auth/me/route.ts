import { NextResponse } from 'next/server';
import { errorResponse, forwardToBackend } from '@/lib/admin-proxy';
import { toSessionAdmin } from '@/lib/session-admin';

// Asks the backend who the signed-in admin is RIGHT NOW (role and permissions come fresh from the
// database), instead of trusting what was stored in the token at sign-in. A suspended or reset admin
// gets a 401 here, so the panel can send them back to sign in.
export async function GET(): Promise<NextResponse> {
  const response = await forwardToBackend('/admin-panel/auth/me', { method: 'GET' });
  if (!response.ok) return response;
  const admin = toSessionAdmin(await response.json());
  if (!admin) return errorResponse('The server sent an unexpected response.', 502);
  return NextResponse.json({ admin }, { headers: { 'Cache-Control': 'no-store' } });
}
