'use client';

import { useState, useEffect, useCallback } from 'react';
import { fetchPayments } from '../api/payments.api';
import { useFilters } from '@/hooks/useFilters';
import { usePagination } from '@/hooks/usePagination';
import type { Payment, PaymentFilters } from '../types/payment.types';

const INITIAL_FILTERS: PaymentFilters = { status: '', fromDate: '', toDate: '' };

export function usePayments() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const filters = useFilters<PaymentFilters>(INITIAL_FILTERS);
  const pagination = usePagination({ total });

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

  return { payments, total, loading, error, filters, pagination, refresh: load };
}
