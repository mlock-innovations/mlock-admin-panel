import { NextRequest, NextResponse } from 'next/server';
import { proxyToBackend } from '../../../app-content/_proxy';

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ ruleId: string }> },
): Promise<NextResponse> {
  const { ruleId } = await params;
  const body: unknown = await req.json();
  return proxyToBackend('PUT', `/admin-panel/pricing/rules/${encodeURIComponent(ruleId)}`, body);
}
