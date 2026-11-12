import { forwardToBackend } from '@/lib/backend-proxy';
import type { NextResponse } from 'next/server';

export async function GET(_req: Request, { params }: { params: Promise<{ alertId: string }> }): Promise<NextResponse> {
  const { alertId } = await params;
  return forwardToBackend(`/admin-panel/alerts/${encodeURIComponent(alertId)}`, 'Failed to load the alert');
}
