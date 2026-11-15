'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Booking } from '@/features/bookings/types/booking.types';
import { fetchUserBookingsOnDay } from '../api/user-day-bookings.api';

interface DayResult {
  date: string;
  bookings: Booking[];
  total: number;
}

// The bookings one customer made on the chosen day, or nothing while no day is chosen.
// Every result is stored with the day it belongs to and only returned while that day is still the chosen one,
// so clicking from one day to another never shows the old day's bookings under the new day.
export function useUserDayBookings(userId: string, date: string | null) {
  const [result, setResult] = useState<DayResult | null>(null);
  const [failure, setFailure] = useState<{ date: string; message: string } | null>(null);

  const load = useCallback(async () => {
    if (date === null) return;
    setFailure(null);
    try {
      const data = await fetchUserBookingsOnDay(userId, date);
      setResult({ date, bookings: data.data, total: data.total });
    } catch (err) {
      setFailure({ date, message: err instanceof Error ? err.message : 'Failed to load the bookings' });
    }
  }, [userId, date]);

  useEffect(() => {
    void load();
  }, [load]);

  const current = result !== null && result.date === date ? result : null;
  const error = failure !== null && failure.date === date ? failure.message : '';

  return {
    bookings: current?.bookings ?? [],
    total: current?.total ?? 0,
    error,
    loading: date !== null && current === null && error === '',
  };
}
