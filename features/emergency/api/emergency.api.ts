import type {
  EmergencyStationStatus,
  EmergencyOfflineResult,
  EmergencyRestoreResult,
} from '../types/emergency.types';
import { apiErrorMessage } from '../lib/emergency-list';

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.status === 401) { window.location.href = '/login'; throw new Error('Unauthenticated'); }
  const body: unknown = await res.json().catch(() => null);
  if (!res.ok) throw new Error(apiErrorMessage(body, res.status));
  if (typeof body === 'object' && body !== null && 'data' in body) return (body as { data: T }).data;
  return body as T;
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
