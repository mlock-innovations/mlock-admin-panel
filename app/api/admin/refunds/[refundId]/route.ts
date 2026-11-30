import { adminFetch, unauthorized } from '@/lib/api-proxy';
import { NextResponse } from 'next/server';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ refundId: string }> }
): Promise<NextResponse> {
  const { refundId } = await params;
  const { data, status, ok } = await adminFetch(`/admin-panel/refunds/${refundId}`);
  if (status === 401) return unauthorized();
  if (!ok) return NextResponse.json({ error: 'Failed to fetch refund' }, { status });
  return NextResponse.json(data);
}
