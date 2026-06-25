'use client';

import { useState, useEffect, useCallback } from 'react';
import { fetchDashboardStats } from '../api/dashboard.api';
import type { DashboardStats } from '../types/dashboard.types';
import { REFRESH_INTERVAL_DASHBOARD } from '@/utils/constants';

interface UseDashboardResult {
  stats: DashboardStats | null;
  loading: boolean;
  error: string;
  refresh: () => void;
}

export function useDashboard(): UseDashboardResult {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchDashboardStats();
      setStats(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const interval = setInterval(() => void load(), REFRESH_INTERVAL_DASHBOARD);
    return () => clearInterval(interval);
  }, [load]);

  return { stats, loading, error, refresh: load };
}
