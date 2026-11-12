import { NextResponse } from 'next/server';
import { proxyToBackend } from '../../app-content/_proxy';

// Development only: the backend answers 404 here when the Locker Simulator is off.
export async function GET(): Promise<NextResponse> {
  return proxyToBackend('GET', '/admin-panel/dev-simulator/status');
}
