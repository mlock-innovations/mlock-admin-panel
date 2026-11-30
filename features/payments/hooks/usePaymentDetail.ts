'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchPaymentDetail } from '../api/payments.api';
import type { PaymentDetail } from '../types/payment.types';

// Loads one payment with its refunds and activity log. `reload` fetches it again.
// If a slower, older request finishes after a newer one, its answer is ignored.
export function usePaymentDetail(paymentId: string | null) {
  const [detail, setDetail] = useState<PaymentDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const requestCounter = useRef(0);

  const load = useCallback(async () => {
    if (!paymentId) {
      setDetail(null);
      return;
    }
    requestCounter.current += 1;
    const requestNumber = requestCounter.current;
    setLoading(true);
    setError('');
    try {
      const result = await fetchPaymentDetail(paymentId);
      if (requestNumber === requestCounter.current) setDetail(result);
    } catch (err) {
      if (requestNumber === requestCounter.current) {
        setError(err instanceof Error ? err.message : 'Failed to load payment');
      }
    } finally {
      if (requestNumber === requestCounter.current) setLoading(false);
    }
  }, [paymentId]);

  useEffect(() => {
    void load();
  }, [load]);

  return { detail, loading, error, reload: load };
}
