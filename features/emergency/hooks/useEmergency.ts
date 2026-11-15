'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  fetchEmergencyStatus,
  triggerEmergencyOffline,
  triggerEmergencyRestore,
} from '../api/emergency.api';
import type { EmergencyStationStatus } from '../types/emergency.types';
import { REFRESH_INTERVAL_EMERGENCY } from '@/utils/constants';

export function useEmergency() {
  const [stations, setStations] = useState<EmergencyStationStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [loadedAt, setLoadedAt] = useState<string | null>(null);
  const initialLoadDone = useRef(false);

  const load = useCallback(async () => {
    // Only show the spinner on the very first load
    if (!initialLoadDone.current) setLoading(true);
    try {
      const data = await fetchEmergencyStatus();
      setStations(data);
      setLoadedAt(new Date().toISOString());
      setError('');
      initialLoadDone.current = true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load emergency status');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const interval = setInterval(() => void load(), REFRESH_INTERVAL_EMERGENCY);
    return () => clearInterval(interval);
  }, [load]);

  const dismissMessages = useCallback(() => {
    setActionError('');
    setActionSuccess('');
  }, []);

  const goOffline = useCallback(async (stationId: string, reason: string): Promise<boolean> => {
    setActionLoading(stationId);
    setActionError('');
    setActionSuccess('');
    try {
      const result = await triggerEmergencyOffline(stationId, reason);
      setActionSuccess(
        `${result.station_name} is now offline. ${result.lockers_set_to_maintenance} locker${result.lockers_set_to_maintenance !== 1 ? 's' : ''} set to maintenance.`
      );
      await load();
      setActionLoading(null);
      return true;
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to trigger emergency offline');
      setActionLoading(null);
      return false;
    }
  }, [load]);

  const restore = useCallback(async (stationId: string): Promise<boolean> => {
    setActionLoading(stationId);
    setActionError('');
    setActionSuccess('');
    try {
      const result = await triggerEmergencyRestore(stationId);
      setActionSuccess(
        `Station restored to ${result.restored_to_status}. ${result.lockers_restored} locker${result.lockers_restored !== 1 ? 's' : ''} restored.`
      );
      await load();
      setActionLoading(null);
      return true;
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to restore station');
      setActionLoading(null);
      return false;
    }
  }, [load]);

  return {
    stations,
    loading,
    error,
    actionLoading,
    actionError,
    actionSuccess,
    loadedAt,
    dismissMessages,
    goOffline,
    restore,
    refresh: () => void load(),
  };
}
