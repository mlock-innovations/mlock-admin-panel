'use client';
import { useState, useEffect, useCallback } from 'react';
import { fetchLockerDetail, updateLockerStatus, updateLockerDetails, deleteLocker } from '../api/lockers.api';
import type { LockerDetail } from '../types/locker.types';
import type { LockerEditPayload } from '../api/lockers.api';

interface UseLockerDetailResult {
  detail: LockerDetail | null;
  loading: boolean;
  error: string;
  statusLoading: boolean;
  statusError: string;
  editLoading: boolean;
  editError: string;
  deleteLoading: boolean;
  deleteError: string;
  changeStatus: (newStatus: string) => Promise<boolean>;
  editDetails: (payload: LockerEditPayload) => Promise<boolean>;
  removeLocker: () => Promise<boolean>;
  refresh: () => void;
}

export function useLockerDetail(lockerId: string | null): UseLockerDetailResult {
  const [detail, setDetail] = useState<LockerDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [statusLoading, setStatusLoading] = useState(false);
  const [statusError, setStatusError] = useState('');
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState('');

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

  const editDetails = useCallback(async (payload: LockerEditPayload): Promise<boolean> => {
    if (!lockerId) return false;
    setEditLoading(true);
    setEditError('');
    try {
      await updateLockerDetails(lockerId, payload);
      await load();
      setEditLoading(false);
      return true;
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Failed to update locker');
      setEditLoading(false);
      return false;
    }
  }, [lockerId, load]);

  const removeLocker = useCallback(async (): Promise<boolean> => {
    if (!lockerId) return false;
    setDeleteLoading(true);
    setDeleteError('');
    try {
      await deleteLocker(lockerId);
      setDeleteLoading(false);
      return true;
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Failed to delete locker');
      setDeleteLoading(false);
      return false;
    }
  }, [lockerId]);

  return {
    detail, loading, error,
    statusLoading, statusError, changeStatus,
    editLoading, editError, editDetails,
    deleteLoading, deleteError, removeLocker,
    refresh: load,
  };
}
