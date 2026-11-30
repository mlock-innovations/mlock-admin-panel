'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchUserBookingCalendar } from '../api/user-activity.api';
import type { UserCalendarDay } from '../types/activity.types';

// How many bookings one customer made on each day of a month. It refetches when the month changes.
export function useUserBookingCalendar(userId: string, year: number, month: number) {
  const [days, setDays] = useState<UserCalendarDay[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  // Counts requests, so a slow answer for an older month can never replace the answer for a newer one.
  const latest = useRef(0);

  const load = useCallback(async () => {
    latest.current += 1;
    const requestId = latest.current;
    setLoading(true);
    setError('');
    try {
      const data = await fetchUserBookingCalendar(userId, year, month);
      if (requestId !== latest.current) return;
      setDays(data.days);
    } catch (err) {
      if (requestId !== latest.current) return;
      setError(err instanceof Error ? err.message : 'Failed to load the booking calendar');
    } finally {
      if (requestId === latest.current) setLoading(false);
    }
  }, [userId, year, month]);

  useEffect(() => {
    void load();
  }, [load]);

  return { days, loading, error };
}
