import type { Station, StationDetail } from '../types/station.types';

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.status === 401) { window.location.href = '/login'; throw new Error('Unauthenticated'); }
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { error?: string };
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function fetchStations(): Promise<Station[]> {
  const res = await fetch('/api/admin/stations');
  return handleResponse<Station[]>(res);
}

export async function fetchStationDetail(stationId: string): Promise<StationDetail> {
  const res = await fetch(`/api/admin/stations/${stationId}`);
  return handleResponse<StationDetail>(res);
}

export async function updateStationStatus(stationId: string, status: string): Promise<void> {
  const res = await fetch(`/api/admin/stations/${stationId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  await handleResponse<unknown>(res);
}

export interface StationEditPayload {
  name?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  pincode?: string;
  landmark?: string;
  area?: string;
  contact_phone?: string;
  wifi_ssid?: string;
  wifi_password?: string;
  is_indoor?: boolean;
}

export async function updateStationDetails(stationId: string, payload: StationEditPayload): Promise<void> {
  const res = await fetch(`/api/admin/stations/${stationId}/details`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  await handleResponse<unknown>(res);
}

export async function deleteStation(stationId: string): Promise<void> {
  const res = await fetch(`/api/admin/stations/${stationId}`, {
    method: 'DELETE',
  });
  await handleResponse<unknown>(res);
}
