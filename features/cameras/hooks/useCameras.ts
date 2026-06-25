'use client';

import { useState } from 'react';
import { useAdminFetch } from '@/hooks/useAdminFetch';
import type { CameraStation } from '../types/camera.types';

export function useCameras() {
  const { data: stations, loading } = useAdminFetch<CameraStation[]>('/api/admin/stations');
  const [selectedStation, setSelectedStation] = useState('');
  return { stations: stations ?? [], loading, selectedStation, setSelectedStation };
}
