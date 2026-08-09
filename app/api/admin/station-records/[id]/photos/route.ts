import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const STATION_SEARCH_URL = process.env.STATION_SEARCH_SERVICE_URL ?? 'http://localhost:3002';
const STATION_SEARCH_SECRET = process.env.STATION_SEARCH_INTERNAL_SECRET ?? '';
const COOKIE_NAME = 'mlock_admin_token';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });

  const { id } = await params;

  // Read the incoming multipart form from the browser, then re-wrap it
  // into a fresh FormData to forward to station-search-service — we can't
  // just pipe the raw request body through, since Node's fetch needs a
  // FormData/Blob it constructs itself to set the multipart boundary correctly.
  const incomingForm = await req.formData();
  const file = incomingForm.get('photo');
  if (!file || !(file instanceof Blob)) {
    return NextResponse.json({ error: 'photo file is required' }, { status: 400 });
  }

  const outgoingForm = new FormData();
  outgoingForm.append('photo', file);

  const res = await fetch(`${STATION_SEARCH_URL}/api/v1/stations/${id}/photos`, {
    method: 'POST',
    headers: {
      'x-internal-secret': STATION_SEARCH_SECRET,
    },
    body: outgoingForm,
  });
  const data = await res.json();
  if (!res.ok) return NextResponse.json({ error: data.error?.message ?? data.message }, { status: res.status });
  return NextResponse.json(data.data);
}
