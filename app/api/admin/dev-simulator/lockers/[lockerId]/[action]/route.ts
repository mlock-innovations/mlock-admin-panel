import { NextRequest, NextResponse } from 'next/server';
import { proxyToBackend } from '../../../../app-content/_proxy';

const ACTIONS = new Set(['close-door']);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Only the close-door action is forwarded (the app opens doors), and only for a well-formed locker id.
export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ lockerId: string; action: string }> },
): Promise<NextResponse> {
  const { lockerId, action } = await context.params;
  if (!UUID.test(lockerId) || !ACTIONS.has(action)) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  return proxyToBackend('POST', `/admin-panel/dev-simulator/lockers/${lockerId}/${action}`);
}
