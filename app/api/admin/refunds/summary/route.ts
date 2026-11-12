import { adminFetch, unauthorized } from '@/lib/api-proxy';
import { NextResponse } from 'next/server';

export async function GET(): Promise<NextResponse> {
  const { data, status, ok } = await adminFetch('/admin-panel/refunds/summary');
  if (status === 401) return unauthorized();
  if (!ok) return NextResponse.json({ error: 'Failed to fetch refund summary' }, { status });
  return NextResponse.json(data);
}
