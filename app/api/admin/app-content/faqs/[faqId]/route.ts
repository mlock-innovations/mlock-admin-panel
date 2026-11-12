import { NextRequest, NextResponse } from 'next/server';
import { proxyToBackend } from '../../_proxy';

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ faqId: string }> },
): Promise<NextResponse> {
  const { faqId } = await params;
  const body: unknown = await req.json();
  return proxyToBackend('PUT', `/admin-panel/app-content/faqs/${encodeURIComponent(faqId)}`, body);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ faqId: string }> },
): Promise<NextResponse> {
  const { faqId } = await params;
  return proxyToBackend('DELETE', `/admin-panel/app-content/faqs/${encodeURIComponent(faqId)}`);
}
