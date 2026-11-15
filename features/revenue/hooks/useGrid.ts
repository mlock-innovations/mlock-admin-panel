'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchBreakdown } from '../api/report.api';
import { gridUnit, rangeKey } from '../lib/report-grid';
import type { ReportFilters } from '../lib/report-query';
import type { BreakdownRow } from '../types/report.types';

// The date-by-hour rows for the chosen dates. Rows are only handed out while they match the current dates and filters,
// so a changed choice shows a loading placeholder instead of a grid that looks empty.
export function useGrid(filters: ReportFilters, problem: string | null, enabled: boolean) {
  const [loaded, setLoaded] = useState<{ key: string; rows: BreakdownRow[] } | null>(null);
  const [error, setError] = useState('');
  const latest = useRef(0);

  const load = useCallback(async () => {
    if (!enabled || problem) return;
    const mine = ++latest.current;
    const key = rangeKey(filters);
    setError('');
    try {
      const response = await fetchBreakdown({ ...filters, interval: gridUnit(filters.from, filters.to) }, 'time_hour');
      if (mine === latest.current) setLoaded({ key, rows: response.rows });
    } catch (err) {
      if (mine === latest.current) setError(err instanceof Error ? err.message : 'Failed to load the busiest times');
    }
  }, [enabled, filters, problem]);

  useEffect(() => {
    void load();
  }, [load]);

  return { rows: loaded && loaded.key === rangeKey(filters) ? loaded.rows : null, error, retry: load };
}
