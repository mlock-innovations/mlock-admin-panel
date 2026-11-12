import { NextRequest, NextResponse } from 'next/server';
import { errorResponse, forwardToBackend, isRecord } from '@/lib/admin-proxy';
import { proxyToBackend } from '../app-content/_proxy';

// The kiosk list with each kiosk's restart state, for the Restart card. The backend checks the hardware read permission.
export async function GET(): Promise<NextResponse> {
  return proxyToBackend('GET', '/admin-panel/kiosks');
}

// Registers a kiosk screen at a station. The answer holds the screen's credential, which the backend can never show again,
// so it is passed on untouched and never kept (forwardToBackend marks it no-store). Only the two fields the backend
// expects are sent on. The backend checks the hardware write permission and the length rules, and keeps the audit entry.
export async function POST(req: NextRequest): Promise<NextResponse> {
  const body: unknown = await req.json().catch(() => undefined);
  const stationId = isRecord(body) ? body['station_id'] : undefined;
  const name = isRecord(body) ? body['name'] : undefined;
  if (typeof stationId !== 'string' || typeof name !== 'string') {
    return errorResponse('A station and a name are required.', 400);
  }
  return forwardToBackend('/admin-panel/kiosks', { method: 'POST', body: { station_id: stationId, name } });
}
