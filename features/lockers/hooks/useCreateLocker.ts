'use client';
import { useState, useCallback } from 'react';
import { createLockerRecord } from '../api/locker-records.api';
import type { CreateLockerPayload, CreatedLockerRecord } from '../api/locker-records.api';

interface UseCreateLockerResult {
  createLoading: boolean;
  createError: string;
  createLocker: (payload: CreateLockerPayload) => Promise<CreatedLockerRecord | null>;
}

export function useCreateLocker(): UseCreateLockerResult {
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState('');

  const createLocker = useCallback(async (payload: CreateLockerPayload): Promise<CreatedLockerRecord | null> => {
    setCreateLoading(true);
    setCreateError('');
    try {
      const locker = await createLockerRecord(payload);
      setCreateLoading(false);
      return locker;
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Failed to create locker');
      setCreateLoading(false);
      return null;
    }
  }, []);

  return { createLoading, createError, createLocker };
}
