import { NextRequest, NextResponse } from 'next/server';
import { proxyToBackend } from '../_proxy';

export async function POST(req: NextRequest): Promise<NextResponse> {
  const body: unknown = await req.json();
  return proxyToBackend('POST', '/admin-panel/app-content/faqs', body);
}
