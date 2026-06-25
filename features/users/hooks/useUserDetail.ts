'use client';

import { useState, useEffect, useCallback } from 'react';
import { fetchUserDetail, deactivateUser, reactivateUser } from '../api/users.api';
import type { UserDetail } from '../types/user.types';

export function useUserDetail(userId: string | null) {
  const [detail, setDetail] = useState<UserDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState('');

  const load = useCallback(async () => {
    if (!userId) { setDetail(null); return; }
    setLoading(true);
    setError('');
    try {
      const data = await fetchUserDetail(userId);
      setDetail(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load user');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => { void load(); }, [load]);

  const suspend = useCallback(async (reason: string): Promise<boolean> => {
    if (!userId) return false;
    setActionLoading(true);
    setActionError('');
    try {
      await deactivateUser(userId, reason);
      await load();
      setActionLoading(false);
      return true;
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Action failed');
      setActionLoading(false);
      return false;
    }
  }, [userId, load]);

  const reactivate = useCallback(async (): Promise<boolean> => {
    if (!userId) return false;
    setActionLoading(true);
    setActionError('');
    try {
      await reactivateUser(userId);
      await load();
      setActionLoading(false);
      return true;
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Action failed');
      setActionLoading(false);
      return false;
    }
  }, [userId, load]);

  return { detail, loading, error, actionLoading, actionError, suspend, reactivate, clearActionError: () => setActionError('') };
}
