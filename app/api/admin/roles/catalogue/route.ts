import { NextResponse } from 'next/server';
import { forwardToBackend } from '@/lib/admin-proxy';

// The permissions the role editor offers, served by the backend so the panel never keeps its own copy.
export async function GET(): Promise<NextResponse> {
  return forwardToBackend('/admin-panel/roles/catalogue', { method: 'GET' });
}
