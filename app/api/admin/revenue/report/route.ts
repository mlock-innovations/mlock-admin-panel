import { backendFetch } from '@/lib/backend-fetch';
import { isReportSection } from '@/features/revenue/lib/report-sections';
import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const ADMIN_API_URL = process.env.NEXT_PUBLIC_ADMIN_API_URL ?? 'http://localhost:3010';
const COOKIE_NAME = 'mlock_admin_token';

interface BackendError {
  error?: { message?: string };
  message?: string;
}

// One doorway for the five parts of the revenue report: ?section=summary|breakdown|customers|money-flow|export.
// Only those five names are forwarded, so the browser can never choose an arbitrary backend path.
export async function GET(req: NextRequest): Promise<NextResponse> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });

  const params = new URLSearchParams(req.nextUrl.searchParams);
  const section = params.get('section') ?? '';
  if (!isReportSection(section)) return NextResponse.json({ error: 'Unknown report section' }, { status: 400 });
  params.delete('section');

  const search = params.toString();
  const url = `${ADMIN_API_URL}/admin-panel/revenue/report/${section}${search ? `?${search}` : ''}`;
  const res = await backendFetch(url, { headers: { Authorization: `Bearer ${token}` } });

  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as BackendError | null;
    return NextResponse.json({ error: body?.error?.message ?? body?.message ?? 'Request failed' }, { status: res.status });
  }

  if (section === 'export') {
    return new NextResponse(await res.text(), {
      status: 200,
      headers: {
        'Content-Type': res.headers.get('content-type') ?? 'text/csv; charset=utf-8',
        'Content-Disposition': res.headers.get('content-disposition') ?? 'attachment; filename="revenue.csv"',
      },
    });
  }

  const data = (await res.json()) as { data: unknown };
  return NextResponse.json(data.data);
}
