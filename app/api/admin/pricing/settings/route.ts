import { NextRequest, NextResponse } from 'next/server';
import { proxyToBackend } from '../../app-content/_proxy';

export async function GET(): Promise<NextResponse> {
  return proxyToBackend('GET', '/admin-panel/pricing/settings');
}

export async function PUT(req: NextRequest): Promise<NextResponse> {
  const body: unknown = await req.json();
  return proxyToBackend('PUT', '/admin-panel/pricing/settings', body);
}
