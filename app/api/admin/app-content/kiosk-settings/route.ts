import { NextRequest, NextResponse } from 'next/server';
import { proxyToBackend } from '../_proxy';

export async function PUT(req: NextRequest): Promise<NextResponse> {
  const body: unknown = await req.json();
  return proxyToBackend('PUT', '/admin-panel/app-content/kiosk-settings', body);
}
