'use client';

import { useCallback, useEffect, useState } from 'react';
import { fetchBookingsSummary } from '../api/bookings.api';
import type { BookingsSummary } from '../lib/bookings-summary';

// Loads the totals for the cards at the top of the Bookings page. The cards stay
// on screen while a refresh runs, so only the first load shows a skeleton.
export function useBookingsSummary() {
  const [summary, setSummary] = useState<BookingsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setSummary(await fetchBookingsSummary());
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load the bookings summary');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return { summary, loading, error, refresh: load };
}
