'use client';

import { useState, useEffect, useCallback } from 'react';
import { fetchRefunds, fetchRefundSummary, retryRefund } from '../api/refunds.api';
import { useFilters } from '@/hooks/useFilters';
import { usePagination } from '@/hooks/usePagination';
import type { Refund, RefundSummary, RefundFilters } from '../types/refund.types';

const INITIAL_FILTERS: RefundFilters = { status: '', fromDate: '', toDate: '' };

export function useRefunds() {
  const [refunds, setRefunds] = useState<Refund[]>([]);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState<RefundSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'list' | 'reconciliation'>('list');

  const filters = useFilters<RefundFilters>(INITIAL_FILTERS);
  const pagination = usePagination({ total });

  const loadRefunds = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [refundData, summaryData] = await Promise.all([
        fetchRefunds(filters.applied, pagination.page, pagination.pageSize),
        fetchRefundSummary(),
      ]);
      setRefunds(refundData.data);
      setTotal(refundData.total);
      setSummary(summaryData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load refunds');
    } finally {
      setLoading(false);
    }
  }, [filters.applied, pagination.page, pagination.pageSize]);

  useEffect(() => { void loadRefunds(); }, [loadRefunds]);

  const originalApply = filters.apply;
  filters.apply = useCallback(() => {
    pagination.reset();
    originalApply();
  }, [pagination, originalApply]);

  const retry = useCallback(async (refundId: string) => {
    setRetryingId(refundId);
    try {
      await retryRefund(refundId);
      await loadRefunds();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to retry refund');
    } finally {
      setRetryingId(null);
    }
  }, [loadRefunds]);

  return {
    refunds, total, summary, loading, error,
    filters, pagination, activeTab, setActiveTab,
    retryingId, retry, refresh: loadRefunds,
  };
}
