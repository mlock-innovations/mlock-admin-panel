'use client';

import { useState, useEffect, useCallback } from 'react';

interface FetchState<T> {
  data: T | null;
  loading: boolean;
  error: string;
  refetch: () => void;
}

export function useAdminFetch<T>(
  path: string,
  options: { refreshInterval?: number } = {}
): FetchState<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetch_ = useCallback(async () => {
    if (!path) {
      setLoading(false);
      return;
    }
    try {
      const res = await fetch(path);
      if (res.status === 401) {
        window.location.href = '/login';
        return;
      }
      if (!res.ok) throw new Error(`Request failed: ${res.status}`);
      const json = await res.json();
      setData(json);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, [path]);

  useEffect(() => {
    setLoading(true);
    fetch_();
    if (options.refreshInterval) {
      const interval = setInterval(fetch_, options.refreshInterval);
      return () => clearInterval(interval);
    }
  }, [fetch_, options.refreshInterval]);

  return { data, loading, error, refetch: fetch_ };
}
