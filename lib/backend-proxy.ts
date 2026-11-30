import { NextResponse } from 'next/server';
import { adminFetch, unauthorized } from './api-proxy';
import { backendErrorMessage } from './backend-error-message';

// Sends one request to the backend with the admin's login and passes the answer back to the browser.
// Errors always come back as { error: "readable text" }.
export async function forwardToBackend(path: string, fallbackMessage: string, init?: RequestInit): Promise<NextResponse> {
  let result: Awaited<ReturnType<typeof adminFetch>>;
  try {
    result = await adminFetch(path, init);
  } catch {
    return NextResponse.json({ error: 'Could not reach the server. Try again in a moment.' }, { status: 502 });
  }
  if (result.status === 401) return unauthorized();
  if (!result.ok) {
    return NextResponse.json({ error: backendErrorMessage(result.data, fallbackMessage) }, { status: result.status });
  }
  return NextResponse.json(result.data);
}
