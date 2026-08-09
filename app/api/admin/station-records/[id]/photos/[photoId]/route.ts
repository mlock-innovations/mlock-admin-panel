import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const STATION_SEARCH_URL = process.env.STATION_SEARCH_SERVICE_URL ?? 'http://localhost:3002';
const STATION_SEARCH_SECRET = process.env.STATION_SEARCH_INTERNAL_SECRET ?? '';
const COOKIE_NAME = 'mlock_admin_token';

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; photoId: string }> }
): Promise<NextResponse> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });

  const { id, photoId } = await params;

  const res = await fetch(`${STATION_SEARCH_URL}/api/v1/stations/${id}/photos/${photoId}`, {
    method: 'DELETE',
    headers: { 'x-internal-secret': STATION_SEARCH_SECRET },
  });
  const data = await res.json();
  if (!res.ok) return NextResponse.json({ error: data.error?.message ?? data.message }, { status: res.status });
  return NextResponse.json(data.data);
}
