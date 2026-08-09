import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const INVENTORY_URL = process.env.INVENTORY_SERVICE_URL ?? 'http://localhost:3003';
const COOKIE_NAME = 'mlock_admin_token';

// inventory-service's POST /lockers has no internal-secret auth (a known,
// flagged gap — see backend commit 46229da), so this proxy's only real
// protection is the admin-login check below.
export async function POST(req: NextRequest): Promise<NextResponse> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });

  const body = await req.json();

  const res = await fetch(`${INVENTORY_URL}/api/v1/lockers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) return NextResponse.json({ error: data.error?.message ?? data.message }, { status: res.status });
  return NextResponse.json(data.data);
}
