'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchUserBookingTimeDistribution } from '../api/user-activity.api';
import { heatmapWindow, type HeatmapRange } from '../lib/heatmap-range';
import type { BookingTimeBucket } from '../types/activity.types';

// The day-and-hour booking pattern of one customer for the chosen range. It refetches when the range changes.
export function useUserBookingTimes(userId: string, range: HeatmapRange) {
  const [distribution, setDistribution] = useState<BookingTimeBucket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  // Counts requests, so a slow answer to an older choice can never replace the answer to a newer one.
  const latest = useRef(0);

  const load = useCallback(async () => {
    latest.current += 1;
    const requestId = latest.current;
    setLoading(true);
    setError('');
    try {
      const data = await fetchUserBookingTimeDistribution(userId, heatmapWindow(range, new Date()));
      if (requestId !== latest.current) return;
      setDistribution(data.distribution);
    } catch (err) {
      if (requestId !== latest.current) return;
      setError(err instanceof Error ? err.message : 'Failed to load the booking pattern');
    } finally {
      if (requestId === latest.current) setLoading(false);
    }
  }, [userId, range]);

  useEffect(() => {
    void load();
  }, [load]);

  return { distribution, loading, error };
}
