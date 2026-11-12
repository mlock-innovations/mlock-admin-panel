import { backendFetch } from '@/lib/backend-fetch';
import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const ADMIN_API_URL = process.env.NEXT_PUBLIC_ADMIN_API_URL ?? 'http://localhost:3010';
const COOKIE_NAME = 'mlock_admin_token';

// POST /admin-panel/lockers (locker-crud-admin.routes.ts) is a real,
// admin-JWT-authenticated route. This proxy previously pointed at
// inventory-service's unauthenticated POST /lockers, which was never
// actually ported into the monolith - a dead route, hence "Route not
// found". Fixed to hit the real admin-panel endpoint with the admin's
// session token, matching every other admin proxy in this codebase.
export async function POST(req: NextRequest): Promise<NextResponse> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });

  const body = await req.json();

  const res = await backendFetch(`${ADMIN_API_URL}/admin-panel/lockers`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) return NextResponse.json({ error: data.error?.message ?? data.message }, { status: res.status });
  // Backend wraps the created row one level deeper than this proxy's
  // callers expect: { success, data: { locker } }, not { success, data }.
  return NextResponse.json(data.data.locker);
}
