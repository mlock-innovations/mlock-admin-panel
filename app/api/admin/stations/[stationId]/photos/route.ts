import { backendFetch } from '@/lib/backend-fetch';
import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { adminFetch, unauthorized } from '@/lib/api-proxy';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ stationId: string }> }
): Promise<NextResponse> {
  const { stationId } = await params;
  const { data, status, ok } = await adminFetch(`/admin-panel/stations/${stationId}/photos`);
  if (status === 401) return unauthorized();
  if (!ok) return NextResponse.json(data, { status });
  return NextResponse.json(data);
}

const ADMIN_API_URL = process.env.NEXT_PUBLIC_ADMIN_API_URL ?? 'http://localhost:3010';
const COOKIE_NAME = 'mlock_admin_token';

// Admin-authenticated replacement for the old internal-secret photo upload
// (POST /api/admin/station-records/:id/photos). Can't use the adminFetch
// helper here - it always sets Content-Type: application/json, which
// breaks multipart uploads. So this reads the cookie and calls fetch
// directly, same approach the old route used, just with a Bearer token
// instead of the internal secret header.
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ stationId: string }> }
): Promise<NextResponse> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });

  const { stationId } = await params;

  const incomingForm = await req.formData();
  const file = incomingForm.get('photo');
  if (!file || !(file instanceof Blob)) {
    return NextResponse.json({ error: 'photo file is required' }, { status: 400 });
  }

  const outgoingForm = new FormData();
  outgoingForm.append('photo', file);

  const res = await backendFetch(`${ADMIN_API_URL}/admin-panel/stations/${stationId}/photos`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: outgoingForm,
  });
  const data = await res.json();
  if (!res.ok) return NextResponse.json({ error: data.error?.message ?? data.message }, { status: res.status });
  return NextResponse.json(data.data);
}
