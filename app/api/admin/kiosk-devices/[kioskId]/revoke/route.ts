import { NextRequest, NextResponse } from 'next/server';
import { errorResponse, forwardToBackend, isRecord, isUuid } from '@/lib/admin-proxy';

// Revokes a kiosk screen: it stops working on its next request. The id goes into the backend address, so only a real
// UUID is allowed (this blocks "../" tricks). Only the reason is sent on. The backend checks the hardware write
// permission and the reason length, and keeps the audit entry.
export async function POST(req: NextRequest, { params }: { params: Promise<{ kioskId: string }> }): Promise<NextResponse> {
  const { kioskId } = await params;
  if (!isUuid(kioskId)) return errorResponse('Invalid kiosk id', 400);
  const body: unknown = await req.json().catch(() => undefined);
  const reason = isRecord(body) ? body['reason'] : undefined;
  if (typeof reason !== 'string') return errorResponse('A reason is required.', 400);
  return forwardToBackend(`/admin-panel/kiosks/${kioskId}/revoke`, { method: 'POST', body: { reason } });
}
