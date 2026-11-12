import { NextResponse } from 'next/server';
import { proxyToBackend } from '../_proxy';

// Asks every kiosk to restart itself once nobody is using it. The backend checks the admin's permission and keeps the audit entry.
export async function POST(): Promise<NextResponse> {
  return proxyToBackend('POST', '/admin-panel/app-content/kiosk-restart');
}
