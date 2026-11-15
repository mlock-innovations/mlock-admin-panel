'use client';

import { useCallback, useEffect, useState } from 'react';
import { fetchPaymentsSummary } from '../api/payments.api';
import type { PaymentsSummary } from '../lib/payments-summary';

// Loads the totals for the cards at the top of the Payments page. The cards stay
// on screen while a refresh runs, so only the first load shows a skeleton.
export function usePaymentsSummary() {
  const [summary, setSummary] = useState<PaymentsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setSummary(await fetchPaymentsSummary());
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load the payments summary');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return { summary, loading, error, refresh: load };
}
