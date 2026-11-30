'use client';

import { useState, useEffect, useCallback } from 'react';
import { fetchPayments } from '../api/payments.api';
import { useFilters } from '@/hooks/useFilters';
import { usePagination } from '@/hooks/usePagination';
import type { Payment, PaymentFilters } from '../types/payment.types';

// Rows per page. Small enough that the whole list fits on screen with the pagination bar in view, the same as Bookings.
const PAYMENTS_PAGE_SIZE = 8;

const INITIAL_FILTERS: PaymentFilters = { status: '', fromDate: '', toDate: '', search: '' };

export function usePayments() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const filters = useFilters<PaymentFilters>(INITIAL_FILTERS);
  const pagination = usePagination({ total, pageSize: PAYMENTS_PAGE_SIZE });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchPayments(filters.applied, pagination.page, pagination.pageSize);
      setPayments(result.data);
      setTotal(result.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load payments');
    } finally {
      setLoading(false);
    }
  }, [filters.applied, pagination.page, pagination.pageSize]);

  useEffect(() => { void load(); }, [load]);

  const originalApply = filters.apply;
  filters.apply = useCallback(() => { pagination.reset(); originalApply(); }, [pagination, originalApply]);

  // Apply one or more filters straight away (chips, dates, debounced search) and go back to page 1.
  const applyNow = filters.applyNow;
  const resetPage = pagination.reset;
  const applyFilters = useCallback((updates: Partial<PaymentFilters>) => {
    resetPage();
    applyNow(updates);
  }, [resetPage, applyNow]);

  return { payments, total, loading, error, filters, pagination, applyFilters, refresh: load };
}
