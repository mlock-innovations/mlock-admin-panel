import { forwardToBackend } from '@/lib/backend-proxy';
import type { NextResponse } from 'next/server';

export async function GET(): Promise<NextResponse> {
  return forwardToBackend('/admin-panel/alerts/summary', 'Failed to load the alert counts');
}
