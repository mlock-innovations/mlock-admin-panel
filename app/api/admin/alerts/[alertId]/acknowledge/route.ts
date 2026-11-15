import { forwardToBackend } from '@/lib/backend-proxy';
import type { NextResponse } from 'next/server';

export async function PATCH(req: Request, { params }: { params: Promise<{ alertId: string }> }): Promise<NextResponse> {
  const { alertId } = await params;
  const body = (await req.json().catch(() => ({}))) as { notes?: unknown };
  const notes = typeof body.notes === 'string' && body.notes.trim() !== '' ? body.notes : undefined;
  return forwardToBackend(`/admin-panel/alerts/${encodeURIComponent(alertId)}/acknowledge`, 'Failed to acknowledge the alert', {
    method: 'PATCH',
    body: JSON.stringify(notes === undefined ? {} : { notes }),
  });
}
