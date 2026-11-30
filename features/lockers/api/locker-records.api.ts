export type LockerSize = 'small' | 'medium' | 'large' | 'phone';

export interface CreateLockerPayload {
  stationId: string;
  lockerNumber: string;
  rowPosition: number;
  columnPosition: number;
  size: LockerSize;
  heightCm: number;
  widthCm: number;
  depthCm: number;
}

export interface CreatedLockerRecord {
  id: string;
  stationId: string;
  lockerNumber: string;
  rowPosition: number;
  columnPosition: number;
  size: LockerSize;
  heightCm: number;
  widthCm: number;
  depthCm: number;
  status: string;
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

export async function createLockerRecord(payload: CreateLockerPayload): Promise<CreatedLockerRecord> {
  const res = await fetch('/api/admin/locker-records', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleResponse<CreatedLockerRecord>(res);
}
