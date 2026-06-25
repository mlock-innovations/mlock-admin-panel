'use client';

import { useState, useEffect, useCallback } from 'react';
import { fetchRevenue } from '../api/revenue.api';
import type { RevenueData, RevenueFilters } from '../types/revenue.types';

const INITIAL_FILTERS: RevenueFilters = { interval: '1 day', fromDate: '', toDate: '' };

export function useRevenue() {
  const [data, setData] = useState<RevenueData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState<RevenueFilters>(INITIAL_FILTERS);
  const [activePreset, setActivePreset] = useState(30);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchRevenue(filters);
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load revenue data');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { void load(); }, [load]);

  const applyPreset = useCallback((days: number) => {
    setActivePreset(days);
    const to = new Date();
    const from = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    setFilters({
      fromDate: from.toISOString().split('T')[0],
      toDate: to.toISOString().split('T')[0],
      interval: days <= 7 ? '1 hour' : days <= 30 ? '1 day' : '1 week',
    });
  }, []);

  const setIntervalVal = useCallback((interval: string) => {
    setFilters((f) => ({ ...f, interval }));
  }, []);

  const setFromDate = useCallback((fromDate: string) => {
    setActivePreset(0);
    setFilters((f) => ({ ...f, fromDate }));
  }, []);

  const setToDate = useCallback((toDate: string) => {
    setActivePreset(0);
    setFilters((f) => ({ ...f, toDate }));
  }, []);

  return { data, loading, error, filters, activePreset, applyPreset, setIntervalVal, setFromDate, setToDate };
}
