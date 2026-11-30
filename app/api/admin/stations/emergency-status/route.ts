import { adminFetch, unauthorized } from '@/lib/api-proxy';
import { NextResponse } from 'next/server';

export async function GET(): Promise<NextResponse> {
  const { data, status, ok } = await adminFetch('/admin-panel/stations/emergency-status');
  if (status === 401) return unauthorized();
  if (!ok) return NextResponse.json({ error: 'Failed to fetch emergency status' }, { status });
  return NextResponse.json(data);
}
