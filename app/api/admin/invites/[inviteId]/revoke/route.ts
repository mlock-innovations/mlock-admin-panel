import { NextRequest, NextResponse } from 'next/server';
import { errorResponse, forwardToBackend, isUuid } from '@/lib/admin-proxy';

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ inviteId: string }> },
): Promise<NextResponse> {
  const { inviteId } = await params;
  if (!isUuid(inviteId)) return errorResponse('Invalid invitation id', 400);
  return forwardToBackend(`/admin-panel/invites/${inviteId}/revoke`, { method: 'POST' });
}
