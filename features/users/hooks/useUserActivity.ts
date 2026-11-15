'use client';

import { useState, useEffect, useCallback } from 'react';
import { fetchUserActivity } from '../api/user-activity.api';
import type { UserActivityResponse } from '../types/activity.types';

export function useUserActivity(userId: string | null) {
  const [activity, setActivity] = useState<UserActivityResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!userId) { setActivity(null); return; }
    setLoading(true);
    setError('');
    try {
      setActivity(await fetchUserActivity(userId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load activity');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => { void load(); }, [load]);

  return { activity, loading, error };
}
