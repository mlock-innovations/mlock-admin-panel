import { forwardToBackend } from '@/lib/backend-proxy';
import type { NextResponse } from 'next/server';

const FILTER_KEYS = ['status', 'severity', 'category', 'limit', 'offset'];

export async function GET(req: Request): Promise<NextResponse> {
  const { searchParams } = new URL(req.url);
  const params = new URLSearchParams();
  FILTER_KEYS.forEach((key) => {
    const value = searchParams.get(key);
    if (value) params.set(key, value);
  });
  return forwardToBackend(`/admin-panel/alerts?${params.toString()}`, 'Failed to load alerts');
}
