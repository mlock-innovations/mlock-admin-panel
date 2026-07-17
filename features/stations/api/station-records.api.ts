import type { CreateStationPayload, CreatedStationRecord, AmenityType } from '../types/station-record.types';

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.status === 401) { window.location.href = '/login'; throw new Error('Unauthenticated'); }
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { error?: string };
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function createStationRecord(payload: CreateStationPayload): Promise<CreatedStationRecord> {
  const res = await fetch('/api/admin/station-records', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleResponse<CreatedStationRecord>(res);
}

export async function uploadStationPhoto(stationId: string, file: File): Promise<void> {
  const form = new FormData();
  form.append('photo', file);
  const res = await fetch(`/api/admin/station-records/${stationId}/photos`, {
    method: 'POST',
    body: form,
  });
  await handleResponse<unknown>(res);
}

export async function fetchAmenityTypes(): Promise<AmenityType[]> {
  const res = await fetch('/api/admin/amenity-types');
  return handleResponse<AmenityType[]>(res);
}
