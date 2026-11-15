import { backendFetch } from '@/lib/backend-fetch';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { extractApiError } from '@/features/notifications/lib/api-error';

const ADMIN_API_URL = process.env.NEXT_PUBLIC_ADMIN_API_URL ?? 'http://localhost:3010';
const COOKIE_NAME = 'mlock_admin_token';

export async function DELETE(_req: Request, { params }: { params: Promise<{ templateId: string }> }): Promise<NextResponse> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
  const { templateId } = await params;
  const res = await backendFetch(`${ADMIN_API_URL}/admin-panel/templates/${templateId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const { message, code } = extractApiError(data, 'Could not delete the template.');
    return NextResponse.json({ error: message, code }, { status: res.status });
  }
  return NextResponse.json(data ?? { success: true });
}
