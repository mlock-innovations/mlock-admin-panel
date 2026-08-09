import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const STATION_SEARCH_URL = process.env.STATION_SEARCH_SERVICE_URL ?? 'http://localhost:3002';
const COOKIE_NAME = 'mlock_admin_token';

// GET /stations/:id on station-search-service is public (no internal
// secret needed), but this proxy still gates on admin login since it's
// only used inside the admin panel.
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });

  const { id } = await params;

  const res = await fetch(`${STATION_SEARCH_URL}/api/v1/stations/${id}`);
  const data = await res.json();
  if (!res.ok) return NextResponse.json({ error: data.error?.message ?? data.message }, { status: res.status });
  return NextResponse.json(data.data);
}
