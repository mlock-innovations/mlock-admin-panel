'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useFilters } from '@/hooks/useFilters';
import { usePagination } from '@/hooks/usePagination';
import { fetchAlertList } from '../api/alerts.api';
import type { AlertItem } from '../types/alert.types';

export const ALERTS_PAGE_SIZE = 10;

export type AlertListFilters = { status: string; severity: string; category: string };

const INITIAL_FILTERS: AlertListFilters = { status: '', severity: '', category: '' };

// The alerts list: filters that apply at once, numbered pages, and loading and error state.
// If filters change while a request is still running, the older answer is ignored.
export function useAlertList() {
  const [rows, setRows] = useState<AlertItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const latest = useRef(0);

  const filters = useFilters<AlertListFilters>(INITIAL_FILTERS);
  const pagination = usePagination({ total, pageSize: ALERTS_PAGE_SIZE });
  const { applied, applyNow } = filters;
  const { page, pageSize, reset } = pagination;

  const load = useCallback(async () => {
    const id = ++latest.current;
    setLoading(true);
    setError('');
    try {
      const result = await fetchAlertList(applied, page, pageSize);
      if (id !== latest.current) return;
      setRows(result.rows);
      setTotal(result.total);
    } catch (err) {
      if (id !== latest.current) return;
      setError(err instanceof Error ? err.message : 'Failed to load alerts');
    } finally {
      if (id === latest.current) setLoading(false);
    }
  }, [applied, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  // Changing a filter always goes back to the first page.
  const applyFilters = useCallback(
    (updates: Partial<AlertListFilters>) => {
      reset();
      applyNow(updates);
    },
    [reset, applyNow],
  );

  return { rows, total, loading, error, filters, pagination, applyFilters, refresh: load };
}
