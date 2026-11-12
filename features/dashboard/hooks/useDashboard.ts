'use client';

import { useCallback, useEffect, useReducer } from 'react';
import { fetchDashboardStats } from '../api/dashboard.api';
import { createDashboardState, dashboardReducer } from '../lib/dashboard-state';
import type { DashboardStats } from '../types/dashboard.types';
import { REFRESH_INTERVAL_DASHBOARD } from '@/utils/constants';

interface UseDashboardResult {
  stats: DashboardStats | null;
  // True only while there is nothing to show yet.
  loading: boolean;
  // True while a later reload runs; the old numbers stay on screen.
  refreshing: boolean;
  error: string;
  // When the numbers on screen were last fetched successfully.
  updatedAt: Date | null;
  refresh: () => void;
}

export function useDashboard(): UseDashboardResult {
  const [state, dispatch] = useReducer(dashboardReducer, undefined, createDashboardState);

  const load = useCallback(async () => {
    dispatch({ type: 'loadStarted' });
    try {
      const stats = await fetchDashboardStats();
      dispatch({ type: 'loaded', stats, at: new Date() });
    } catch (err) {
      dispatch({ type: 'failed', message: err instanceof Error ? err.message : 'Failed to load dashboard' });
    }
  }, []);

  useEffect(() => {
    void load();
    const interval = setInterval(() => void load(), REFRESH_INTERVAL_DASHBOARD);
    return () => clearInterval(interval);
  }, [load]);

  return {
    stats: state.stats,
    loading: state.loading,
    refreshing: state.refreshing,
    error: state.error,
    updatedAt: state.updatedAt,
    refresh: load,
  };
}
