'use client';

import { useState, useEffect, useCallback } from 'react';
import { fetchLockerDetail, updateLockerStatus } from '../api/lockers.api';
import type { LockerDetail } from '../types/locker.types';

interface UseLockerDetailResult {
  detail: LockerDetail | null;
  loading: boolean;
  error: string;
  statusLoading: boolean;
  statusError: string;
  changeStatus: (newStatus: string) => Promise<boolean>;
  refresh: () => void;
}

export function useLockerDetail(lockerId: string | null): UseLockerDetailResult {
  const [detail, setDetail] = useState<LockerDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [statusLoading, setStatusLoading] = useState(false);
  const [statusError, setStatusError] = useState('');

  const load = useCallback(async () => {
    if (!lockerId) { setDetail(null); return; }
    setLoading(true);
    setError('');
    try {
      const data = await fetchLockerDetail(lockerId);
      setDetail(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load locker');
    } finally {
      setLoading(false);
    }
  }, [lockerId]);

  useEffect(() => { void load(); }, [load]);

  const changeStatus = useCallback(async (newStatus: string): Promise<boolean> => {
    if (!lockerId) return false;
    setStatusLoading(true);
    setStatusError('');
    try {
      await updateLockerStatus(lockerId, newStatus);
      await load();
      setStatusLoading(false);
      return true;
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Failed to update status');
      setStatusLoading(false);
      return false;
    }
  }, [lockerId, load]);

  return { detail, loading, error, statusLoading, statusError, changeStatus, refresh: load };
}
