export interface StationPhoto {
  id: string;
  station_id: string;
  url: string;
  blob_name: string;
  display_order: number;
  created_at: string;
}

interface StationRecordWithPhotos {
  photos?: StationPhoto[];
  [key: string]: unknown;
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.status === 401) { window.location.href = '/login'; throw new Error('Unauthenticated'); }
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { error?: string };
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function fetchStationPhotos(stationId: string): Promise<StationPhoto[]> {
  const res = await fetch(`/api/admin/station-records/${stationId}`);
  const data = await handleResponse<StationRecordWithPhotos>(res);
  return data.photos ?? [];
}

export async function uploadStationPhotoToExisting(stationId: string, file: File): Promise<void> {
  const form = new FormData();
  form.append('photo', file);
  const res = await fetch(`/api/admin/station-records/${stationId}/photos`, {
    method: 'POST',
    body: form,
  });
  await handleResponse<unknown>(res);
}

export async function deleteStationPhoto(stationId: string, photoId: string): Promise<void> {
  const res = await fetch(`/api/admin/station-records/${stationId}/photos/${photoId}`, {
    method: 'DELETE',
  });
  await handleResponse<unknown>(res);
}
