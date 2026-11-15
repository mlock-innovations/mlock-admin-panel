import { adminFetch, unauthorized } from '@/lib/api-proxy';
import { NextResponse } from 'next/server';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ bookingId: string }> }
): Promise<NextResponse> {
  const { bookingId } = await params;
  const body = await req.json().catch(() => ({}));
  const { data, status, ok } = await adminFetch(
    `/admin-panel/bookings/${bookingId}/resolve-door-open`,
    { method: 'POST', body: JSON.stringify(body) }
  );
  if (status === 401) return unauthorized();
  if (!ok) return NextResponse.json(data, { status });
  return NextResponse.json(data);
}
