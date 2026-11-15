import { NextResponse } from 'next/server';
import { forwardToBackend } from '@/lib/admin-proxy';

/** My own recent activity (the backend returns only the signed-in admin's rows, newest first). */
export async function GET(): Promise<NextResponse> {
  return forwardToBackend('/admin-panel/auth/activity', { method: 'GET' });
}
