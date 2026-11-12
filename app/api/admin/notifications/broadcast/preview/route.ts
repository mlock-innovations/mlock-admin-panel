import { backendFetch } from '@/lib/backend-fetch';
import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const ADMIN_API_URL = process.env.NEXT_PUBLIC_ADMIN_API_URL ?? 'http://localhost:3010';
const COOKIE_NAME = 'mlock_admin_token';

interface BackendEnvelope {
  success?: boolean;
  data?: unknown;
  error?: { code?: string; message?: string };
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });

  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const res = await backendFetch(`${ADMIN_API_URL}/admin-panel/notifications/broadcast/preview`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
  const envelope = (await res.json().catch(() => null)) as BackendEnvelope | null;
  if (!res.ok) {
    return NextResponse.json(
      { error: envelope?.error?.message ?? 'Preview failed', code: envelope?.error?.code },
      { status: res.status },
    );
  }
  return NextResponse.json({ data: envelope?.data });
}
