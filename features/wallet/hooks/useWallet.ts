'use client';

import { useState, useCallback } from 'react';
import { fetchWallet } from '../api/wallet.api';
import type { WalletData } from '../types/wallet.types';

export function useWallet() {
  const [data, setData] = useState<WalletData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const lookup = useCallback(async (userId: string) => {
    if (!userId.trim()) return;
    setLoading(true);
    setError('');
    try {
      const result = await fetchWallet(userId.trim());
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load wallet');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  return { data, loading, error, lookup };
}
