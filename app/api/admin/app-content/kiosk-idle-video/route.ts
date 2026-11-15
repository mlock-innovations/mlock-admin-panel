import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { backendFetch } from '@/lib/backend-fetch';
import { KIOSK_VIDEO_MAX_BYTES, checkVideoFile } from '@/features/kiosk/lib/kiosk-video';

const ADMIN_API_URL = process.env.NEXT_PUBLIC_ADMIN_API_URL ?? 'http://localhost:3010';
const COOKIE_NAME = 'mlock_admin_token';
const BACKEND_URL = `${ADMIN_API_URL}/admin-panel/app-content/kiosk-idle-video`;

const UNREACHABLE = 'The server could not be reached. Try again in a moment.';

interface BackendReply {
  data?: unknown;
  message?: string;
  error?: { message?: string };
}

// The panel reads errors as { error: "text" }; the backend sends { error: { message } }.
function failure(message: string, status: number): NextResponse {
  return NextResponse.json({ error: message }, { status });
}

async function relay(res: Response): Promise<NextResponse> {
  const payload = (await res.json().catch(() => ({}))) as BackendReply;
  if (!res.ok) return failure(payload.error?.message ?? payload.message ?? 'Request failed', res.status);
  return NextResponse.json(payload.data ?? null, { status: res.status, headers: { 'Cache-Control': 'no-store' } });
}

// Uploads the kiosk idle video. A bad file is refused here, before 50 MB is sent anywhere; the backend checks it again.
// No Content-Type is set on purpose: sending a multipart body adds its own, with the boundary marker the backend needs.
export async function POST(req: NextRequest): Promise<NextResponse> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return failure('Unauthenticated', 401);

  const incoming = await req.formData().catch(() => null);
  const file = incoming?.get('video');
  if (!(file instanceof Blob)) return failure('Choose a video file to upload.', 400);

  const name = file instanceof File ? file.name : '';
  const check = checkVideoFile({ name, type: file.type, size: file.size });
  if (!check.ok) return failure(check.problem, file.size > KIOSK_VIDEO_MAX_BYTES ? 413 : 422);

  const outgoing = new FormData();
  outgoing.append('video', file, name === '' ? 'video.mp4' : name);

  try {
    const res = await backendFetch(BACKEND_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: outgoing,
      cache: 'no-store',
    });
    return await relay(res);
  } catch {
    return failure(UNREACHABLE, 502);
  }
}

// Removes the kiosk idle video. The backend also puts a stored "video" style back to the animation.
export async function DELETE(_req: NextRequest): Promise<NextResponse> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return failure('Unauthenticated', 401);

  try {
    const res = await backendFetch(BACKEND_URL, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    return await relay(res);
  } catch {
    return failure(UNREACHABLE, 502);
  }
}
