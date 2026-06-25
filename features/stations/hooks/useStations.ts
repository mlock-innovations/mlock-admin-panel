'use client';

import { useState, useEffect, useCallback } from 'react';
import { fetchStations } from '../api/stations.api';
import type { Station } from '../types/station.types';

interface UseStationsResult {
  stations: Station[];
  loading: boolean;
  error: string;
  refresh: () => void;
}

export function useStations(): UseStationsResult {
  const [stations, setStations] = useState<Station[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchStations();
      setStations(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load stations');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  return { stations, loading, error, refresh: load };
}
