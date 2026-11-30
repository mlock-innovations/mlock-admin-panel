import { NextResponse } from 'next/server';
import { proxyToBackend } from '../../app-content/_proxy';

export async function GET(): Promise<NextResponse> {
  return proxyToBackend('GET', '/admin-panel/dev-simulator/lockers');
}
