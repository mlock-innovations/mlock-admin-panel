import { NextRequest, NextResponse } from 'next/server';
import { errorResponse, forwardToBackend, isUuid } from '@/lib/admin-proxy';

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ userId: string }> },
): Promise<NextResponse> {
  const { userId } = await params;
  if (!isUuid(userId)) return errorResponse('Invalid user id', 400);
  return forwardToBackend(`/admin-panel/roles/users/${userId}/reactivate`, { method: 'POST' });
}
