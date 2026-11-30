import type { DoorAction, SimulatorData } from '../types/simulator.types';

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.status === 401) { window.location.href = '/login'; throw new Error('Unauthenticated'); }
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { error?: string };
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

/**
 * True only when the backend has the Locker Simulator switched on (development).
 * Never redirects or throws: in production the backend answers 404, which simply means "not available".
 */
export async function isSimulatorAvailable(): Promise<boolean> {
  try {
    const res = await fetch('/api/admin/dev-simulator/status', { cache: 'no-store' });
    if (!res.ok) return false;
    const body = await res.json() as { enabled?: boolean } | null;
    return body?.enabled === true;
  } catch {
    return false;
  }
}

export async function fetchSimulator(): Promise<SimulatorData> {
  const res = await fetch('/api/admin/dev-simulator/lockers', { cache: 'no-store' });
  return handleResponse<SimulatorData>(res);
}

export async function sendDoorAction(lockerId: string, action: DoorAction): Promise<void> {
  const res = await fetch(`/api/admin/dev-simulator/lockers/${lockerId}/${action}`, { method: 'POST' });
  await handleResponse<unknown>(res);
}
