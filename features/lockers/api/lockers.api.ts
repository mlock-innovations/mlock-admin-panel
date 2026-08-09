import type { LockerDetail, StationWithLockers } from '../types/locker.types';
import type { StationOption } from '../types/locker.types';

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.status === 401) { window.location.href = '/login'; throw new Error('Unauthenticated'); }
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { error?: string };
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function fetchStationsForLockers(): Promise<StationOption[]> {
  const res = await fetch('/api/admin/stations');
  return handleResponse<StationOption[]>(res);
}

export async function fetchStationLockers(stationId: string): Promise<StationWithLockers> {
  const res = await fetch(`/api/admin/stations/${stationId}`);
  return handleResponse<StationWithLockers>(res);
}

export async function fetchLockerDetail(lockerId: string): Promise<LockerDetail> {
  const res = await fetch(`/api/admin/lockers/${lockerId}`);
  return handleResponse<LockerDetail>(res);
}

export async function updateLockerStatus(lockerId: string, status: string): Promise<void> {
  const res = await fetch(`/api/admin/lockers/${lockerId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  await handleResponse<unknown>(res);
}

export interface LockerEditPayload {
  locker_number?: string;
  physical_position?: string;
  size_id?: string;
}

export async function updateLockerDetails(lockerId: string, payload: LockerEditPayload): Promise<void> {
  const res = await fetch(`/api/admin/lockers/${lockerId}/details`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  await handleResponse<unknown>(res);
}

export async function deleteLocker(lockerId: string): Promise<void> {
  const res = await fetch(`/api/admin/lockers/${lockerId}`, {
    method: 'DELETE',
  });
  await handleResponse<unknown>(res);
}
