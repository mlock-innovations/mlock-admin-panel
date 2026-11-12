'use client';

import { useCallback, useEffect, useState } from 'react';
import { fetchMyActivity } from '../api/account.api';
import type { ActivityEntry } from '../types/account.types';

export function useMyActivity() {
  const [entries, setEntries] = useState<ActivityEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setEntries(await fetchMyActivity());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load your recent activity.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { entries, loading, error, reload };
}
