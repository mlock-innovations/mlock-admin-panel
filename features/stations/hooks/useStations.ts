'use client';

import { useState, useEffect, useCallback } from 'react';
import { fetchStations, type FetchStationsOptions } from '../api/stations.api';
import type { Station } from '../types/station.types';

interface UseStationsResult {
  stations: Station[];
  loading: boolean;
  error: string;
  refresh: () => void;
}

// Pass { deleted: true } to load the soft-deleted stations instead of the live ones.
export function useStations(options: FetchStationsOptions = {}): UseStationsResult {
  const deleted = options.deleted === true;
  const [stations, setStations] = useState<Station[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchStations({ deleted });
      setStations(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load stations');
    } finally {
      setLoading(false);
    }
  }, [deleted]);

  useEffect(() => { void load(); }, [load]);

  return { stations, loading, error, refresh: load };
}
