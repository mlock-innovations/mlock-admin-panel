'use client';

import { useState, useEffect } from 'react';
import { fetchPaymentDetail } from '../api/payments.api';
import type { PaymentDetail } from '../types/payment.types';

export function usePaymentDetail(paymentId: string | null) {
  const [detail, setDetail] = useState<PaymentDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!paymentId) { setDetail(null); return; }
    setLoading(true);
    setError('');
    fetchPaymentDetail(paymentId)
      .then((d) => { setDetail(d); setLoading(false); })
      .catch((err: unknown) => { setError(err instanceof Error ? err.message : 'Failed to load payment'); setLoading(false); });
  }, [paymentId]);

  return { detail, loading, error };
}
