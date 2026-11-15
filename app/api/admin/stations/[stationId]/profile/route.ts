import { adminFetch, unauthorized } from '@/lib/api-proxy';
import { NextResponse } from 'next/server';

// Full station-profile edit (name, address, WiFi creds, etc). Kept separate
// from the sibling route.ts, whose PATCH is dedicated to status-only
// changes and already targets /admin-panel/stations/:stationId/status -
// Next.js only allows one handler per HTTP method per route file, so this
// full-profile edit gets its own path rather than overloading that one.
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ stationId: string }> }
): Promise<NextResponse> {
  const { stationId } = await params;
  const body = await req.json().catch(() => ({}));
  const { data, status, ok } = await adminFetch(
    `/admin-panel/stations/${stationId}`,
    { method: 'PATCH', body: JSON.stringify(body) }
  );
  if (status === 401) return unauthorized();
  if (!ok) return NextResponse.json(data, { status });
  return NextResponse.json(data);
}
