'use client';

import { useState, useEffect, useCallback } from 'react';
import { fetchShiftReport } from '../api/shift.api';
import type { ShiftHandoffReport } from '../types/shift.types';

interface UseShiftReportResult {
  report: ShiftHandoffReport | null;
  loading: boolean;
  error: string;
  refresh: () => void;
}

export function useShiftReport(): UseShiftReportResult {
  const [report, setReport] = useState<ShiftHandoffReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchShiftReport();
      setReport(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load shift report');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return { report, loading, error, refresh: load };
}
