import type { ShiftHandoffReport } from '../types/shift.types';

export async function fetchShiftReport(): Promise<ShiftHandoffReport> {
  const res = await fetch('/api/admin/shift');
  if (res.status === 401) { window.location.href = '/login'; throw new Error('Unauthenticated'); }
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json() as Promise<ShiftHandoffReport>;
}
