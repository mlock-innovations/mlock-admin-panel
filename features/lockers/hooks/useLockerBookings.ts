'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Booking } from '@/features/bookings/types/booking.types';
import { fetchLockerBookings } from '../api/lockers.api';
import { pageCount } from '../lib/locker-history';

export const LOCKER_BOOKINGS_PAGE_SIZE = 10;

interface UseLockerBookingsResult {
  bookings: Booking[];
  total: number;
  /** Counted from 0. */
  page: number;
  pages: number;
  loading: boolean;
  error: string;
  setPage: (page: number) => void;
  reload: () => void;
}

// The booking history of one locker, a page at a time. Nothing is fetched until `enabled`
// is true, so the Bookings tab only costs a request once somebody opens it.
export function useLockerBookings(lockerId: string, enabled: boolean): UseLockerBookingsResult {
  const [pageState, setPageState] = useState({ lockerId, page: 0 });
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const latestRequest = useRef(0);

  // A page number belongs to one locker. Another locker always starts on its first page.
  const page = pageState.lockerId === lockerId ? pageState.page : 0;
  const setPage = useCallback((next: number) => setPageState({ lockerId, page: next }), [lockerId]);

  const load = useCallback(async () => {
    if (!enabled) return;
    const request = ++latestRequest.current;
    setLoading(true);
    setError('');
    try {
      const result = await fetchLockerBookings(lockerId, page, LOCKER_BOOKINGS_PAGE_SIZE);
      // A newer request has started since this one, so its answer is out of date.
      if (request !== latestRequest.current) return;
      setBookings(result.data);
      setTotal(result.total);
    } catch (err) {
      if (request !== latestRequest.current) return;
      setError(err instanceof Error ? err.message : 'Failed to load bookings');
    } finally {
      if (request === latestRequest.current) setLoading(false);
    }
  }, [enabled, lockerId, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const reload = useCallback(() => {
    void load();
  }, [load]);

  return { bookings, total, page, pages: pageCount(total, LOCKER_BOOKINGS_PAGE_SIZE), loading, error, setPage, reload };
}
