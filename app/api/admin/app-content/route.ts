import { NextResponse } from 'next/server';
import { proxyToBackend } from './_proxy';

export async function GET(): Promise<NextResponse> {
  return proxyToBackend('GET', '/admin-panel/app-content');
}
