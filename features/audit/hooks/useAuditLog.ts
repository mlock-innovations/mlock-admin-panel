'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useFilters } from '@/hooks/useFilters';
import { usePagination } from '@/hooks/usePagination';
import { fetchAuditLog } from '../api/audit.api';
import { EMPTY_AUDIT_FILTERS, type AuditFilters } from '../lib/audit-query';
import type { AuditEntry } from '../types/audit.types';

export const AUDIT_PAGE_SIZE = 9;

// The audit log list: filters that apply at once, numbered pages, loading and error state.
// If filters change while a request is still running, the older answer is ignored.
export function useAuditLog() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const latest = useRef(0);

  const filters = useFilters<AuditFilters>(EMPTY_AUDIT_FILTERS);
  const pagination = usePagination({ total, pageSize: AUDIT_PAGE_SIZE });
  const { applied, applyNow } = filters;
  const { page, pageSize, reset } = pagination;

  const load = useCallback(async () => {
    const id = ++latest.current;
    setLoading(true);
    setError('');
    try {
      const result = await fetchAuditLog(applied, page, pageSize);
      if (id !== latest.current) return;
      setEntries(result.data);
      setTotal(result.total);
    } catch (err) {
      if (id !== latest.current) return;
      setError(err instanceof Error ? err.message : 'Failed to load the audit log');
    } finally {
      if (id === latest.current) setLoading(false);
    }
  }, [applied, page, pageSize]);

  useEffect(() => {
    void load();
  }, [load]);

  // Changing a filter always goes back to the first page.
  const applyFilters = useCallback(
    (updates: Partial<AuditFilters>) => {
      reset();
      applyNow(updates);
    },
    [reset, applyNow],
  );

  return { entries, total, loading, error, filters, pagination, applyFilters, refresh: load };
}
