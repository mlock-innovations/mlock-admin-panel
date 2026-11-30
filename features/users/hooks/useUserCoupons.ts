'use client';

import { useCallback, useEffect, useState } from 'react';
import { fetchUserCoupons } from '@/features/coupons/api/coupons.api';
import type { UserCouponsResponse } from '@/features/coupons/types/coupon.types';

// The coupons one customer has used, with how much they saved.
export function useUserCoupons(userId: string | null) {
  const [data, setData] = useState<UserCouponsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!userId) {
      setData(null);
      return;
    }
    setLoading(true);
    setError('');
    try {
      setData(await fetchUserCoupons(userId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load coupon history');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load]);

  return { data, loading, error };
}
