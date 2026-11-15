'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { fetchUsage, fetchBookingCalendar, fetchRevenueByStation } from '../api/analytics.api';
import { fetchStations } from '@/features/stations/api/stations.api';
import type { UsageResponse, BookingCalendarResponse, RevenueByStationResponse } from '../types/analytics.types';
import type { Station } from '@/features/stations/types/station.types';

export type HeatmapView = 'month' | 'year';

export function useAnalytics() {
  const [interval, setIntervalValue] = useState<'day' | 'week' | 'month'>('day');
  const [stationId, setStationId] = useState<string>('');
  const [stations, setStations] = useState<Station[]>([]);
  const [usage, setUsage] = useState<UsageResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const now = new Date();
  const [heatmapView, setHeatmapView] = useState<HeatmapView>('month');
  const [heatmapMonthYear, setHeatmapMonthYear] = useState(now.getFullYear());
  const [heatmapMonthIndex, setHeatmapMonthIndex] = useState(now.getMonth());
  const [heatmapYear, setHeatmapYear] = useState(now.getFullYear());

  const [calendar, setCalendar] = useState<BookingCalendarResponse | null>(null);
  const [heatmapLoading, setHeatmapLoading] = useState(true);
  const [heatmapError, setHeatmapError] = useState('');

  const [revenueByStation, setRevenueByStation] = useState<RevenueByStationResponse | null>(null);
  const [revenueLoading, setRevenueLoading] = useState(true);
  const [revenueError, setRevenueError] = useState('');

  useEffect(() => { void fetchStations().then(setStations).catch(() => undefined); }, []);

  useEffect(() => {
    let cancelled = false;
    setRevenueLoading(true);
    setRevenueError('');
    fetchRevenueByStation()
      .then((data) => { if (cancelled === false) setRevenueByStation(data); })
      .catch((err) => { if (cancelled === false) setRevenueError(err instanceof Error ? err.message : 'Failed to load revenue by station'); })
      .finally(() => { if (cancelled === false) setRevenueLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const usageRequestId = useRef(0);
  const loadUsage = useCallback(async () => {
    const requestId = ++usageRequestId.current;
    setLoading(true);
    setError('');
    try {
      const usageData = await fetchUsage(interval);
      if (requestId !== usageRequestId.current) return;
      setUsage(usageData);
    } catch (err) {
      if (requestId !== usageRequestId.current) return;
      setError(err instanceof Error ? err.message : 'Failed to load usage data');
    } finally {
      if (requestId === usageRequestId.current) setLoading(false);
    }
  }, [interval]);

  useEffect(() => { void loadUsage(); }, [loadUsage]);

  // requestId guard: every load bumps a counter and only applies its result
  // if it's still the most recently fired request when it resolves - avoids
  // an older request resolving after a newer one and overwriting the view
  // with stale data.
  const heatmapRequestId = useRef(0);
  const loadHeatmap = useCallback(async () => {
    const requestId = ++heatmapRequestId.current;
    setHeatmapLoading(true);
    setHeatmapError('');
    try {
      const data = await fetchBookingCalendar(
        heatmapView === 'month' ? heatmapMonthYear : heatmapYear,
        stationId || undefined,
        heatmapView === 'month' ? heatmapMonthIndex + 1 : undefined,
      );
      if (requestId !== heatmapRequestId.current) return;
      setCalendar(data);
    } catch (err) {
      if (requestId !== heatmapRequestId.current) return;
      setHeatmapError(err instanceof Error ? err.message : 'Failed to load booking activity');
    } finally {
      if (requestId === heatmapRequestId.current) setHeatmapLoading(false);
    }
  }, [heatmapView, heatmapMonthYear, heatmapMonthIndex, heatmapYear, stationId]);

  useEffect(() => { void loadHeatmap(); }, [loadHeatmap]);

  const goPrevPeriod = useCallback(() => {
    if (heatmapView === 'month') {
      setHeatmapMonthIndex((m) => {
        if (m === 0) { setHeatmapMonthYear((y) => y - 1); return 11; }
        return m - 1;
      });
    } else {
      setHeatmapYear((y) => y - 1);
    }
  }, [heatmapView]);

  const goNextPeriod = useCallback(() => {
    if (heatmapView === 'month') {
      setHeatmapMonthIndex((m) => {
        if (m === 11) { setHeatmapMonthYear((y) => y + 1); return 0; }
        return m + 1;
      });
    } else {
      setHeatmapYear((y) => y + 1);
    }
  }, [heatmapView]);

  return {
    interval, setInterval: setIntervalValue,
    stationId, setStationId, stations,
    usage, loading, error,
    heatmapView, setHeatmapView,
    heatmapMonthYear, heatmapMonthIndex, heatmapYear,
    calendar, heatmapLoading, heatmapError,
    goPrevPeriod, goNextPeriod,
    revenueByStation, revenueLoading, revenueError,
    currentYear: now.getFullYear(), currentMonthIndex: now.getMonth(),
  };
}
