'use client';

import { useCallback, useEffect, useState } from 'react';
import { fetchRefundTotals } from '../api/refunds-panel.api';
import type { RefundSummaryTotals } from '../lib/refund-summary';

// The counts and money totals above the refunds list. If they cannot be loaded, the list below still works.
export function useRefundTotals() {
  const [totals, setTotals] = useState<RefundSummaryTotals | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setTotals(await fetchRefundTotals());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load refund totals');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return { totals, loading, error, refresh: load };
}
