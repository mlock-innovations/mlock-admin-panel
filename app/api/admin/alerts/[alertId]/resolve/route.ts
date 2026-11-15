import { forwardToBackend } from '@/lib/backend-proxy';
import type { NextResponse } from 'next/server';

export async function PATCH(req: Request, { params }: { params: Promise<{ alertId: string }> }): Promise<NextResponse> {
  const { alertId } = await params;
  const body = (await req.json().catch(() => ({}))) as { resolution_notes?: unknown };
  const resolutionNotes = typeof body.resolution_notes === 'string' ? body.resolution_notes : '';
  return forwardToBackend(`/admin-panel/alerts/${encodeURIComponent(alertId)}/resolve`, 'Failed to resolve the alert', {
    method: 'PATCH',
    body: JSON.stringify({ resolution_notes: resolutionNotes }),
  });
}
