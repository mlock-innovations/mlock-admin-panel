import type { CameraStation } from '../types/camera.types';

export async function fetchCameraStations(): Promise<CameraStation[]> {
  const res = await fetch('/api/admin/stations');
  if (!res.ok) throw new Error('Failed to load stations');
  return res.json() as Promise<CameraStation[]>;
}
