'use client';

import { useCallback, useEffect, useState } from 'react';
import { fetchUsersSummary } from '../api/users.api';
import type { UsersSummary } from '../lib/users-summary';

// Loads the totals for the cards at the top of the Users page. The cards stay
// on screen while a refresh runs, so only the first load shows a skeleton.
export function useUsersSummary() {
  const [summary, setSummary] = useState<UsersSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setSummary(await fetchUsersSummary());
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load the users summary');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return { summary, loading, error, refresh: load };
}
