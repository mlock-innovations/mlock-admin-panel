import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const NOTIFICATION_API_URL = process.env.NOTIFICATION_SERVICE_URL ?? 'http://localhost:3008';
const INTERNAL_SECRET = process.env.INTERNAL_SERVICE_SECRET ?? 'mlock-internal-secret';

export async function POST(req: NextRequest): Promise<NextResponse> {
  const cookieStore = await cookies();
  const token = cookieStore.get('mlock_admin_token')?.value;
  if (!token) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });

  const body = await req.json();
  const res = await fetch(`${NOTIFICATION_API_URL}/notifications/broadcast`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-internal-secret': INTERNAL_SECRET,
    },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) return NextResponse.json(data, { status: res.status });
  return NextResponse.json(data);
}
