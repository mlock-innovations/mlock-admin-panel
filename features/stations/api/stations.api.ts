import type { Station, StationDetail } from '../types/station.types';
import type { CreateStationPayload, CreatedStationRecord, AmenityType, OperatingHours } from '../types/station-record.types';

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.status === 401) { window.location.href = '/login'; throw new Error('Unauthenticated'); }
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { error?: string };
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export interface FetchStationsOptions {
  /** true = load the soft-deleted stations instead of the live ones. */
  deleted?: boolean;
}

export async function fetchStations(options: FetchStationsOptions = {}): Promise<Station[]> {
  const url = options.deleted ? '/api/admin/stations?deleted=true' : '/api/admin/stations';
  const res = await fetch(url);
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
  latitude?: number;
  longitude?: number;
  operating_hours?: OperatingHours;
  amenity_codes?: string[];
}

export async function updateStationDetails(stationId: string, payload: StationEditPayload): Promise<void> {
  const res = await fetch(`/api/admin/stations/${stationId}/profile`, {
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

export async function moveStationToDeleted(stationId: string, reason: string): Promise<void> {
  const res = await fetch(`/api/admin/stations/${stationId}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason }),
  });
  await handleResponse<unknown>(res);
}

export async function recoverStation(stationId: string): Promise<void> {
  const res = await fetch(`/api/admin/stations/${stationId}/recover`, {
    method: 'POST',
  });
  await handleResponse<unknown>(res);
}

export async function createStation(payload: CreateStationPayload): Promise<CreatedStationRecord> {
  const res = await fetch('/api/admin/stations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleResponse<CreatedStationRecord>(res);
}

export async function fetchAmenityTypes(): Promise<AmenityType[]> {
  const res = await fetch('/api/admin/amenity-types');
  return handleResponse<AmenityType[]>(res);
}
