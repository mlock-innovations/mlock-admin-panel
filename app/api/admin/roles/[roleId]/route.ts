import { NextRequest, NextResponse } from 'next/server';
import { errorResponse, forwardToBackend, isUuid } from '@/lib/admin-proxy';
import { pickRoleFields } from '@/lib/role-proxy';

interface RouteContext {
  params: Promise<{ roleId: string }>;
}

export async function PATCH(req: NextRequest, { params }: RouteContext): Promise<NextResponse> {
  const { roleId } = await params;
  if (!isUuid(roleId)) return errorResponse('That role could not be found.', 400);
  const raw: unknown = await req.json().catch(() => null);
  const picked = pickRoleFields(raw, 'update');
  if (!picked.ok) return errorResponse(picked.message, 400);
  return forwardToBackend(`/admin-panel/roles/${roleId}`, { method: 'PATCH', body: picked.body });
}

export async function DELETE(_req: NextRequest, { params }: RouteContext): Promise<NextResponse> {
  const { roleId } = await params;
  if (!isUuid(roleId)) return errorResponse('That role could not be found.', 400);
  return forwardToBackend(`/admin-panel/roles/${roleId}`, { method: 'DELETE' });
}
