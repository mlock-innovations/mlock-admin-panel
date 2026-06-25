'use client';

import { useState, useEffect, useCallback } from 'react';
import { fetchOneTimeUsers, fetchDormantWalletUsers, fetchPaymentDropoffs } from '../api/churn.api';
import type { OneTimeUser, DormantWalletUser, PaymentDropoff } from '../types/churn.types';

interface UseChurnResult {
  oneTimeUsers: OneTimeUser[];
  dormantWalletUsers: DormantWalletUser[];
  paymentDropoffs: PaymentDropoff[];
  loading: boolean;
  error: string;
  refresh: () => void;
}

export function useChurn(): UseChurnResult {
  const [oneTimeUsers, setOneTimeUsers] = useState<OneTimeUser[]>([]);
  const [dormantWalletUsers, setDormantWalletUsers] = useState<DormantWalletUser[]>([]);
  const [paymentDropoffs, setPaymentDropoffs] = useState<PaymentDropoff[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [one, dormant, dropoffs] = await Promise.all([
        fetchOneTimeUsers(),
        fetchDormantWalletUsers(),
        fetchPaymentDropoffs(),
      ]);
      setOneTimeUsers(one);
      setDormantWalletUsers(dormant);
      setPaymentDropoffs(dropoffs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load churn data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return { oneTimeUsers, dormantWalletUsers, paymentDropoffs, loading, error, refresh: load };
}
