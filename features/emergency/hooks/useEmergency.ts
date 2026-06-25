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
  const pauseRefreshRef = useRef(false);
  const initialLoadDone = useRef(false);

  const load = useCallback(async (isBackground = false) => {
    // Skip background refresh if user is typing
    if (isBackground && pauseRefreshRef.current) return;
    // Only show the spinner on the very first load
    if (!initialLoadDone.current) setLoading(true);
    setError('');
    try {
      const data = await fetchEmergencyStatus();
      setStations(data);
      initialLoadDone.current = true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load emergency status');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(false);
    const interval = setInterval(() => void load(true), REFRESH_INTERVAL_EMERGENCY);
    return () => clearInterval(interval);
  }, [load]);

  const goOffline = useCallback(async (stationId: string, reason: string): Promise<boolean> => {
    setActionLoading(stationId);
    setActionError('');
    setActionSuccess('');
    pauseRefreshRef.current = false;
    try {
      const result = await triggerEmergencyOffline(stationId, reason);
      setActionSuccess(
        `${result.station_name} is now offline. ${result.lockers_set_to_maintenance} lockers set to maintenance.`
      );
      await load(false);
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
    pauseRefreshRef.current = false;
    try {
      const result = await triggerEmergencyRestore(stationId);
      setActionSuccess(
        `Station restored to ${result.restored_to_status}. ${result.lockers_restored} lockers restored.`
      );
      await load(false);
      setActionLoading(null);
      return true;
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to restore station');
      setActionLoading(null);
      return false;
    }
  }, [load]);

  const hasActiveEmergency = stations.some((s) => s.is_emergency);

  return {
    stations,
    loading,
    error,
    actionLoading,
    actionError,
    actionSuccess,
    hasActiveEmergency,
    goOffline,
    restore,
    refresh: () => void load(false),
    pauseRefresh: () => { pauseRefreshRef.current = true; },
    resumeRefresh: () => { pauseRefreshRef.current = false; },
  };
}
