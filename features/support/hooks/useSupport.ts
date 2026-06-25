'use client';

import { useState, useEffect, useCallback } from 'react';
import { fetchTickets } from '../api/support.api';
import { usePagination } from '@/hooks/usePagination';
import type { Ticket, SupportFilters } from '../types/support.types';

const INITIAL_FILTERS: SupportFilters = { status: '', priority: '' };

export function useSupport() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState<SupportFilters>(INITIAL_FILTERS);

  const pagination = usePagination({ total });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchTickets(filters, pagination.page, pagination.pageSize);
      setTickets(result.data);
      setTotal(result.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load tickets');
    } finally {
      setLoading(false);
    }
  }, [filters, pagination.page, pagination.pageSize]);

  useEffect(() => { void load(); }, [load]);

  const setStatus = useCallback((status: string) => {
    setFilters((f) => ({ ...f, status }));
    pagination.reset();
  }, [pagination]);

  const setPriority = useCallback((priority: string) => {
    setFilters((f) => ({ ...f, priority }));
    pagination.reset();
  }, [pagination]);

  const clearFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS);
    pagination.reset();
  }, [pagination]);

  return { tickets, total, loading, error, filters, pagination, setStatus, setPriority, clearFilters, refresh: load };
}
