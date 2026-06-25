'use client';

import { useState, useEffect, useCallback } from 'react';
import { fetchLowBalanceAlerts } from '../api/dashboard.api';
import type { LowBalanceUser } from '../types/dashboard.types';

interface UseLowBalanceAlertsResult {
  users: LowBalanceUser[];
  loading: boolean;
  error: string;
  refresh: () => void;
}

export function useLowBalanceAlerts(): UseLowBalanceAlertsResult {
  const [users, setUsers] = useState<LowBalanceUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchLowBalanceAlerts();
      setUsers(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load alerts');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const interval = setInterval(() => void load(), 60000);
    return () => clearInterval(interval);
  }, [load]);

  return { users, loading, error, refresh: load };
}
