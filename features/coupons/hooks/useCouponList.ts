'use client';

import { useCallback, useEffect, useState } from 'react';
import { deactivateCoupon, fetchCoupons } from '../api/coupons.api';
import type { Coupon } from '../types/coupon.types';

interface UseCouponListResult {
  coupons: Coupon[];
  /** The moment the list was last loaded. A coupon's state (expired, scheduled...) is worked out as of this time. */
  now: Date;
  /** True only until the first list arrives. Later refreshes update the table in place. */
  loading: boolean;
  /** Why the list could not be loaded. Any coupons already on screen stay visible. */
  error: string;
  /** Why the last deactivate failed. Cleared when the next one starts. */
  actionError: string;
  /** Forgets the last deactivate error, e.g. when the confirmation is opened or cancelled. */
  clearActionError: () => void;
  deactivatingId: string | null;
  /** Resolves to true when the coupon was switched off and the list reloaded. */
  deactivate: (couponId: string) => Promise<boolean>;
  refresh: () => Promise<void>;
}

// Loads every coupon once. Search and the status chips then work on this list in the
// browser, so a coupon's state always matches between the chips and the table.
export function useCouponList(): UseCouponListResult {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [now, setNow] = useState<Date>(() => new Date());
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [deactivatingId, setDeactivatingId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      // '' asks for all coupons, whether switched on or off.
      const data = await fetchCoupons('');
      setCoupons(data);
      setNow(new Date());
      setLoaded(true);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load coupons');
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const clearActionError = useCallback(() => setActionError(''), []);

  const deactivate = useCallback(
    async (couponId: string): Promise<boolean> => {
      setDeactivatingId(couponId);
      setActionError('');
      try {
        await deactivateCoupon(couponId);
        await refresh();
        return true;
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Failed to deactivate the coupon');
        return false;
      } finally {
        setDeactivatingId(null);
      }
    },
    [refresh],
  );

  return { coupons, now, loading: !loaded && error === '', error, actionError, clearActionError, deactivatingId, deactivate, refresh };
}
