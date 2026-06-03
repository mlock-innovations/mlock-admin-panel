import { NextResponse } from 'next/server';

const COOKIE_NAME = 'mlock_admin_token';

export async function POST(): Promise<NextResponse> {
  const response = NextResponse.json({ success: true });
  response.cookies.delete(COOKIE_NAME);
  return response;
}
