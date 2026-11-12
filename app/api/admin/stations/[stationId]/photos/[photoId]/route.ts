import { adminFetch, unauthorized } from '@/lib/api-proxy';
import { NextResponse } from 'next/server';

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ stationId: string; photoId: string }> }
): Promise<NextResponse> {
  const { stationId, photoId } = await params;
  const { data, status, ok } = await adminFetch(
    `/admin-panel/stations/${stationId}/photos/${photoId}`,
    { method: 'DELETE' }
  );
  if (status === 401) return unauthorized();
  if (!ok) return NextResponse.json(data, { status });
  return NextResponse.json(data);
}
