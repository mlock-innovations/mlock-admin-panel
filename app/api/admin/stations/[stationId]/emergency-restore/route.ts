import { adminFetch, unauthorized } from '@/lib/api-proxy';
import { NextResponse } from 'next/server';

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ stationId: string }> }
): Promise<NextResponse> {
  const { stationId } = await params;
  const { data, status, ok } = await adminFetch(
    `/admin-panel/stations/${stationId}/emergency-restore`,
    { method: 'POST', body: JSON.stringify({}) }
  );
  if (status === 401) return unauthorized();
  if (!ok) return NextResponse.json(data, { status });
  return NextResponse.json(data);
}
