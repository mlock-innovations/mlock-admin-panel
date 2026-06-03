import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

const ADMIN_API_URL = process.env.NEXT_PUBLIC_ADMIN_API_URL ?? 'http://localhost:3010';
const COOKIE_NAME = 'mlock_admin_token';

export async function adminFetch(
  path: string,
  options: RequestInit = {}
): Promise<{ data: unknown; status: number; ok: boolean }> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  const res = await fetch(`${ADMIN_API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  const data = await res.json();
  return { data, status: res.status, ok: res.ok };
}

export function unauthorized(): NextResponse {
  return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
}

export function proxyError(message: string, status: number): NextResponse {
  return NextResponse.json({ error: message }, { status });
}
