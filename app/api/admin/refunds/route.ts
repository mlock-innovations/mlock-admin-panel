import { adminFetch, unauthorized } from '@/lib/api-proxy';
import { NextResponse } from 'next/server';

export async function GET(req: Request): Promise<NextResponse> {
  const { searchParams } = new URL(req.url);
  const params = new URLSearchParams();
  ['status', 'fromDate', 'toDate', 'limit', 'offset'].forEach((key) => {
    const val = searchParams.get(key);
    if (val) params.set(key, val);
  });
  const { data, status, ok } = await adminFetch(`/admin-panel/refunds?${params.toString()}`);
  if (status === 401) return unauthorized();
  if (!ok) return NextResponse.json({ error: 'Failed to fetch refunds' }, { status });
  return NextResponse.json(data);
}
