'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePagination } from '@/hooks/usePagination';
import { fetchSummary, fetchTickets } from '../api/support.api';
import { EMPTY_SUPPORT_FILTERS, type SupportFilters } from '../lib/support-query';
import type { TicketRow, TicketSummary } from '../types/support.types';

export const SUPPORT_PAGE_SIZE = 20;

// The ticket list and the counts above it. If filters change while a request is running, the older answer is ignored.
export function useSupport() {
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState<TicketSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState<SupportFilters>(EMPTY_SUPPORT_FILTERS);
  const latest = useRef(0);

  const pagination = usePagination({ total, pageSize: SUPPORT_PAGE_SIZE });
  const { page, pageSize, reset } = pagination;

  // quiet = refresh in place, without swapping the table for loading bars.
  const loadList = useCallback(
    async (quiet: boolean) => {
      const id = ++latest.current;
      if (!quiet) setLoading(true);
      setError('');
      try {
        const result = await fetchTickets(filters, page, pageSize);
        if (id !== latest.current) return;
        setTickets(result.data);
        setTotal(result.total);
      } catch (err) {
        if (id !== latest.current) return;
        setError(err instanceof Error ? err.message : 'Failed to load tickets');
      } finally {
        if (id === latest.current) setLoading(false);
      }
    },
    [filters, page, pageSize],
  );

  const loadSummary = useCallback(async () => {
    try {
      setSummary(await fetchSummary());
    } catch {
      // The summary cards show dashes when the counts cannot load. The list still works.
    }
  }, []);

  useEffect(() => {
    void loadList(false);
  }, [loadList]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  // Changing a filter always goes back to the first page.
  const applyFilters = useCallback(
    (updates: Partial<SupportFilters>) => {
      reset();
      setFilters((current) => ({ ...current, ...updates }));
    },
    [reset],
  );

  const clear = useCallback(() => {
    reset();
    setFilters(EMPTY_SUPPORT_FILTERS);
  }, [reset]);

  const refresh = useCallback(async () => {
    await Promise.all([loadList(true), loadSummary()]);
  }, [loadList, loadSummary]);

  return { tickets, total, summary, loading, error, filters, pagination, applyFilters, clear, refresh };
}
