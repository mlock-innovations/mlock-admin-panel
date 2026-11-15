import { NextRequest, NextResponse } from 'next/server';
import { COOKIE_NAME, errorResponse, forwardToBackend, isRecord } from '@/lib/admin-proxy';

/**
 * Change my own password. Only the three fields the backend needs are forwarded.
 * When the backend confirms the change it has ended every session, including this one,
 * so the now-dead session cookie is removed here as well. Failures leave the cookie alone.
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  const raw: unknown = await req.json().catch(() => null);
  if (!isRecord(raw)) return errorResponse('Current password, new password and code are required', 400);
  const { currentPassword, newPassword, code } = raw;
  if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' || typeof code !== 'string') {
    return errorResponse('Current password, new password and code are required', 400);
  }
  const response = await forwardToBackend('/admin-panel/auth/change-password', {
    method: 'POST',
    body: { currentPassword, newPassword, code },
  });
  if (response.ok) response.cookies.delete(COOKIE_NAME);
  return response;
}
