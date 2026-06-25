import type { HardwareData } from '../types/hardware.types';

export async function fetchHardware(): Promise<HardwareData> {
  const res = await fetch('/api/admin/hardware');
  if (res.status === 401) { window.location.href = '/login'; throw new Error('Unauthenticated'); }
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json() as Promise<HardwareData>;
}
