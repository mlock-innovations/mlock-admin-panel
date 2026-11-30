'use client';

import { useCallback, useEffect, useState } from 'react';
import { fetchNotificationsSummary } from '../api/notifications.api';
import type { NotificationsSummary } from '../lib/notifications-summary';

// Loads the totals for the cards at the top of the Notifications page. The cards stay
// on screen while a refresh runs, so only the first load shows a skeleton.
export function useNotificationsSummary() {
  const [summary, setSummary] = useState<NotificationsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setSummary(await fetchNotificationsSummary());
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load the notifications summary');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return { summary, loading, error, refresh: load };
}
