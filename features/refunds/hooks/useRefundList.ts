'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useFilters } from '@/hooks/useFilters';
import { usePagination } from '@/hooks/usePagination';
import { fetchRefundList } from '../api/refunds-panel.api';
import type { Refund } from '../types/refund.types';

export const REFUNDS_PAGE_SIZE = 10;

export type RefundListFilters = { status: string; fromDate: string; toDate: string };

const INITIAL_FILTERS: RefundListFilters = { status: '', fromDate: '', toDate: '' };

// The refunds list: filters that apply at once, numbered pages, and loading and error state.
// If filters change while a request is still running, the older answer is ignored.
export function useRefundList() {
  const [rows, setRows] = useState<Refund[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [loadedAt, setLoadedAt] = useState(() => new Date());
  const latest = useRef(0);

  const filters = useFilters<RefundListFilters>(INITIAL_FILTERS);
  const pagination = usePagination({ total, pageSize: REFUNDS_PAGE_SIZE });
  const { applied, applyNow } = filters;
  const { page, pageSize, reset } = pagination;

  const load = useCallback(async () => {
    const id = ++latest.current;
    setLoading(true);
    setError('');
    try {
      const result = await fetchRefundList(applied, page, pageSize);
      if (id !== latest.current) return;
      setRows(result.rows);
      setTotal(result.total);
      setLoadedAt(new Date());
    } catch (err) {
      if (id !== latest.current) return;
      setError(err instanceof Error ? err.message : 'Failed to load refunds');
    } finally {
      if (id === latest.current) setLoading(false);
    }
  }, [applied, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  // Changing a filter always goes back to the first page.
  const applyFilters = useCallback(
    (updates: Partial<RefundListFilters>) => {
      reset();
      applyNow(updates);
    },
    [reset, applyNow],
  );

  return { rows, total, loading, error, loadedAt, filters, pagination, applyFilters, refresh: load };
}
