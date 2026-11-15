'use client';

import { useState, useEffect, useCallback } from 'react';
import { fetchUserDetail, deactivateUser, reactivateUser, resetStoragePin, restoreAccountDeletion } from '../api/users.api';
import type { UserDetail, ResetStoragePinResult } from '../types/user.types';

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

  // Returns the temporary PIN to the caller only. It is deliberately not kept in this hook's state.
  const resetPin = useCallback(async (reason: string): Promise<ResetStoragePinResult | null> => {
    if (!userId) return null;
    setActionLoading(true);
    setActionError('');
    try {
      const result = await resetStoragePin(userId, reason);
      await load();
      setActionLoading(false);
      return result;
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Action failed');
      setActionLoading(false);
      return null;
    }
  }, [userId, load]);

  // Cancels a pending account deletion. The detail is reloaded, so the "Deletion pending" date disappears.
  const restoreDeletion = useCallback(async (reason: string): Promise<boolean> => {
    if (!userId) return false;
    setActionLoading(true);
    setActionError('');
    try {
      await restoreAccountDeletion(userId, reason);
      await load();
      setActionLoading(false);
      return true;
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Action failed');
      setActionLoading(false);
      return false;
    }
  }, [userId, load]);

  return { detail, loading, error, reload: load, actionLoading, actionError, suspend, reactivate, resetPin, restoreDeletion, clearActionError: () => setActionError('') };
}
