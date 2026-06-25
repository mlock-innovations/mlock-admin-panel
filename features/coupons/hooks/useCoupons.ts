'use client';

import { useState, useEffect, useCallback } from 'react';
import { fetchCoupons, deactivateCoupon } from '../api/coupons.api';
import type { Coupon } from '../types/coupon.types';

export function useCoupons() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterActive, setFilterActive] = useState('');
  const [deactivatingId, setDeactivatingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchCoupons(filterActive);
      setCoupons(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load coupons');
    } finally {
      setLoading(false);
    }
  }, [filterActive]);

  useEffect(() => { void load(); }, [load]);

  const deactivate = useCallback(async (couponId: string) => {
    setDeactivatingId(couponId);
    try {
      await deactivateCoupon(couponId);
      void load();
    } finally {
      setDeactivatingId(null);
    }
  }, [load]);

  return { coupons, loading, error, filterActive, setFilterActive, deactivatingId, deactivate, refresh: load };
}
