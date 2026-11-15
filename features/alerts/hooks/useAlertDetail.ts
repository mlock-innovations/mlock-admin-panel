'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchAlertDetail } from '../api/alerts.api';
import type { AlertDetail } from '../types/alert.types';

// One alert with its linked refund and payment. Mounted with key={alertId} by the page, so a new alert starts fresh.
export function useAlertDetail(alertId: string) {
  const [detail, setDetail] = useState<AlertDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const id = ++latest.current;
    setLoading(true);
    setError('');
    try {
      const result = await fetchAlertDetail(alertId);
      if (id !== latest.current) return;
      setDetail(result);
    } catch (err) {
      if (id !== latest.current) return;
      setError(err instanceof Error ? err.message : 'Failed to load the alert');
    } finally {
      if (id === latest.current) setLoading(false);
    }
  }, [alertId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { detail, loading, error, reload };
}
