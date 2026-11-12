import { backendFetch } from '@/lib/backend-fetch';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const ADMIN_API_URL = process.env.NEXT_PUBLIC_ADMIN_API_URL ?? 'http://localhost:3010';
const COOKIE_NAME = 'mlock_admin_token';

export async function GET(): Promise<NextResponse> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });

  const [alertsRes, commandsRes] = await Promise.all([
    backendFetch(`${ADMIN_API_URL}/admin-panel/hardware/alerts?limit=50`, {
      headers: { Authorization: `Bearer ${token}` },
    }),
    backendFetch(`${ADMIN_API_URL}/admin-panel/hardware/commands?limit=20`, {
      headers: { Authorization: `Bearer ${token}` },
    }),
  ]);

  const [alerts, commands] = await Promise.all([
    alertsRes.json(),
    commandsRes.json(),
  ]);

  return NextResponse.json({
    alerts: alerts.data ?? [],
    commands: commands.data ?? [],
  });
}
