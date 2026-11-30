'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fetchSummary } from '../api/report.api';
import { applyPreset as applyPresetTo, initialFilters, validateFilters, type RangePreset, type ReportFilters } from '../lib/report-query';
import type { SummaryResponse } from '../types/report.types';

// The filters and the report they ask for. While a new answer loads the previous one stays on screen (refreshing),
// and an answer that arrives late for an older choice is thrown away.
export function useRevenueReport() {
  const [filters, setFilters] = useState<ReportFilters>(() => initialFilters(new Date()));
  const [summary, setSummary] = useState<SummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const latest = useRef(0);
  const problem = useMemo(() => validateFilters(filters), [filters]);

  const load = useCallback(async () => {
    if (problem) return;
    const mine = ++latest.current;
    setRefreshing(true);
    setError('');
    try {
      const data = await fetchSummary(filters);
      if (mine === latest.current) setSummary(data);
    } catch (err) {
      if (mine === latest.current) setError(err instanceof Error ? err.message : 'Failed to load revenue data');
    } finally {
      if (mine === latest.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [filters, problem]);

  useEffect(() => { void load(); }, [load]);

  const applyPreset = useCallback((preset: RangePreset) => setFilters((f) => applyPresetTo(f, preset, new Date())), []);
  const update = useCallback((updates: Partial<ReportFilters>) => setFilters((f) => ({ ...f, ...updates })), []);

  return { filters, problem, summary, loading, refreshing, error, applyPreset, update, retry: load };
}
