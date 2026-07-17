import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const STATION_SEARCH_URL = process.env.STATION_SEARCH_SERVICE_URL ?? 'http://localhost:3002';
const STATION_SEARCH_SECRET = process.env.STATION_SEARCH_INTERNAL_SECRET ?? '';
const COOKIE_NAME = 'mlock_admin_token';

// This route talks to station-search-service, a different backend than
// the rest of this admin panel (which talks to booking-admin-service on
// port 3010). Auth here is still gated on the admin being logged in
// (checks the same session cookie every other admin route checks), but
// the outbound call to station-search-service uses its own internal
// secret header, not the admin's JWT — matching how notification-service
// calls already work in this codebase.
export async function POST(req: NextRequest): Promise<NextResponse> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });

  const body = await req.json();

  const res = await fetch(`${STATION_SEARCH_URL}/api/v1/stations`, {
    method: 'POST',
    headers: {
      'x-internal-secret': STATION_SEARCH_SECRET,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) return NextResponse.json({ error: data.error?.message ?? data.message }, { status: res.status });
  return NextResponse.json(data.data);
}
