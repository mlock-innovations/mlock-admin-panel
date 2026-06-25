import type {
  EmergencyStationStatus,
  EmergencyOfflineResult,
  EmergencyRestoreResult,
} from '../types/emergency.types';

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.status === 401) { window.location.href = '/login'; throw new Error('Unauthenticated'); }
  const body = await res.json() as { data?: T; error?: string; success?: boolean };
  if (!res.ok) throw new Error((body.error as string) ?? `Request failed: ${res.status}`);
  return (body.data ?? body) as T;
}

export async function fetchEmergencyStatus(): Promise<EmergencyStationStatus[]> {
  const res = await fetch('/api/admin/stations/emergency-status');
  const body = await handleResponse<{ data: EmergencyStationStatus[] } | EmergencyStationStatus[]>(res);
  if (Array.isArray(body)) return body;
  return (body as { data: EmergencyStationStatus[] }).data;
}

export async function triggerEmergencyOffline(
  stationId: string,
  reason: string
): Promise<EmergencyOfflineResult> {
  const res = await fetch(`/api/admin/stations/${stationId}/emergency-offline`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason }),
  });
  return handleResponse<EmergencyOfflineResult>(res);
}

export async function triggerEmergencyRestore(
  stationId: string
): Promise<EmergencyRestoreResult> {
  const res = await fetch(`/api/admin/stations/${stationId}/emergency-restore`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  return handleResponse<EmergencyRestoreResult>(res);
}
