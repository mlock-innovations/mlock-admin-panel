import { backendFetch } from '@/lib/backend-fetch';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const STATION_SEARCH_URL = process.env.STATION_SEARCH_SERVICE_URL ?? 'http://localhost:3002';
const COOKIE_NAME = 'mlock_admin_token';

// Public endpoint on station-search-service (no internal secret needed on
// that side), but still gated behind admin login here since it's only
// used inside the admin panel's Add Station form.
export async function GET(): Promise<NextResponse> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });

  const res = await backendFetch(`${STATION_SEARCH_URL}/api/v1/amenity-types`);
  const data = await res.json();
  if (!res.ok) return NextResponse.json({ error: data.error?.message ?? data.message }, { status: res.status });
  return NextResponse.json(data.data);
}
