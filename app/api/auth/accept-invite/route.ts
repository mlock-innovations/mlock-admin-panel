import { NextRequest, NextResponse } from 'next/server';
import { errorResponse, forwardToBackend, isRecord } from '@/lib/admin-proxy';

// Public on purpose: the person accepting an invite has no session yet. The invite token is the proof.
// Only token, name and password are forwarded, and no session cookie is ever attached.
export async function POST(req: NextRequest): Promise<NextResponse> {
  const raw: unknown = await req.json().catch(() => null);
  if (!isRecord(raw)) return errorResponse('Name and password are required', 400);
  const { token, name, password } = raw;
  if (typeof token !== 'string' || typeof name !== 'string' || typeof password !== 'string') {
    return errorResponse('Name and password are required', 400);
  }
  const response = await forwardToBackend('/admin-panel/auth/accept-invite', {
    method: 'POST',
    authenticated: false,
    body: { token, name, password },
  });
  if (!response.ok) return response;
  return NextResponse.json({ success: true }, { headers: { 'Cache-Control': 'no-store' } });
}
