import { backendFetch } from '@/lib/backend-fetch';
import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const ADMIN_API_URL = process.env.NEXT_PUBLIC_ADMIN_API_URL ?? 'http://localhost:3010';
const COOKIE_NAME = 'mlock_admin_token';

// Streams a payment's receipt PDF from the backend to the browser. The browser
// opens this same-origin URL directly, so its login cookie is sent
// automatically and the backend token never reaches client-side code.
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ paymentId: string }> }
): Promise<NextResponse> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });

  const { paymentId } = await params;
  const res = await backendFetch(`${ADMIN_API_URL}/admin-panel/payments/${paymentId}/receipt`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: { message?: string }; message?: string } | null;
    const message = body?.error?.message ?? body?.message ?? 'Receipt unavailable';
    return NextResponse.json({ error: message }, { status: res.status });
  }

  const pdf = await res.arrayBuffer();
  return new NextResponse(pdf, {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="receipt-${paymentId}.pdf"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
