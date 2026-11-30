import { NextRequest, NextResponse } from 'next/server';
import { errorResponse, forwardToBackend, isRecord } from '@/lib/admin-proxy';

export async function GET(): Promise<NextResponse> {
  return forwardToBackend('/admin-panel/invites', { method: 'GET' });
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const raw: unknown = await req.json().catch(() => null);
  if (!isRecord(raw)) return errorResponse('Email and role are required', 400);
  const { email, roleId } = raw;
  if (typeof email !== 'string' || typeof roleId !== 'string') {
    return errorResponse('Email and role are required', 400);
  }
  return forwardToBackend('/admin-panel/invites', { method: 'POST', body: { email, roleId } });
}
