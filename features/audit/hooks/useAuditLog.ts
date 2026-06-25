'use client';

import { useState, useEffect, useCallback } from 'react';
import { fetchAuditLog } from '../api/audit.api';
import { usePagination } from '@/hooks/usePagination';
import type { AuditEntry } from '../types/audit.types';

export function useAuditLog() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [entityTypeFilter, setEntityTypeFilter] = useState('');

  const pagination = usePagination({ total });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchAuditLog(entityTypeFilter, pagination.page, pagination.pageSize);
      setEntries(result.data);
      setTotal(result.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load audit log');
    } finally {
      setLoading(false);
    }
  }, [entityTypeFilter, pagination.page, pagination.pageSize]);

  useEffect(() => { void load(); }, [load]);

  const setFilter = useCallback((value: string) => {
    setEntityTypeFilter(value);
    pagination.reset();
  }, [pagination]);

  return { entries, total, loading, error, entityTypeFilter, setFilter, pagination, refresh: load };
}
