'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchBreakdown } from '../api/report.api';
import type { ReportFilters } from '../lib/report-query';
import type { BreakdownRow, RevenueDimension } from '../types/report.types';

// Several slices of the report, fetched together once their section is open.
// While new numbers load the old ones stay on screen, and an answer that arrives late for an older choice is thrown away.
export function useBreakdowns<D extends RevenueDimension>(filters: ReportFilters, problem: string | null, dimensions: readonly D[], enabled: boolean) {
  const [data, setData] = useState<ReadonlyMap<D, BreakdownRow[]> | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const latest = useRef(0);

  const load = useCallback(async () => {
    if (!enabled || problem) return;
    const mine = ++latest.current;
    setRefreshing(true);
    setError('');
    try {
      const results = await Promise.all(dimensions.map((dimension) => fetchBreakdown(filters, dimension)));
      if (mine === latest.current) {
        setData(new Map(dimensions.map((dimension, index): [D, BreakdownRow[]] => [dimension, results[index]?.rows ?? []])));
      }
    } catch (err) {
      if (mine === latest.current) setError(err instanceof Error ? err.message : 'Failed to load revenue data');
    } finally {
      if (mine === latest.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [dimensions, enabled, filters, problem]);

  useEffect(() => {
    void load();
  }, [load]);

  return { data, loading, refreshing, error, retry: load };
}
