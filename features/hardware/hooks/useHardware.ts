'use client';

import { useState, useEffect, useCallback } from 'react';
import { fetchHardware } from '../api/hardware.api';
import type { HardwareData } from '../types/hardware.types';
import { REFRESH_INTERVAL_HARDWARE } from '@/utils/constants';

export function useHardware() {
  const [data, setData] = useState<HardwareData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchHardware();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load hardware data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const interval = setInterval(() => void load(), REFRESH_INTERVAL_HARDWARE);
    return () => clearInterval(interval);
  }, [load]);

  return { data, loading, error, refresh: load };
}
