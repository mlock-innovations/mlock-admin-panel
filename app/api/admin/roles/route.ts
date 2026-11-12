import { NextRequest, NextResponse } from 'next/server';
import { errorResponse, forwardToBackend } from '@/lib/admin-proxy';
import { pickRoleFields } from '@/lib/role-proxy';

export async function GET(): Promise<NextResponse> {
  return forwardToBackend('/admin-panel/roles', { method: 'GET' });
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const raw: unknown = await req.json().catch(() => null);
  const picked = pickRoleFields(raw, 'create');
  if (!picked.ok) return errorResponse(picked.message, 400);
  return forwardToBackend('/admin-panel/roles', { method: 'POST', body: picked.body });
}
