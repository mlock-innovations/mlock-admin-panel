'use client';

import { useCallback, useEffect, useState } from 'react';
import { fetchAlertSummary } from '../api/alerts.api';
import type { AlertSummary } from '../lib/alert-summary';

// The open-alert counts for the cards at the top of the Alerts page.
export function useAlertSummary() {
  const [summary, setSummary] = useState<AlertSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setSummary(await fetchAlertSummary());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load the alert counts');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return { summary, loading, error, refresh: load };
}
