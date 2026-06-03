import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';

export async function GET(): Promise<NextResponse> {
  const admin = await getAdminSession();

  if (!admin) {
    return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
  }

  return NextResponse.json({ admin });
}
