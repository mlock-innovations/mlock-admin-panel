'use client';
import { useState, useEffect, useCallback } from 'react';
import { fetchStationDetail, updateStationStatus, updateStationDetails, deleteStation, moveStationToDeleted } from '../api/stations.api';
import { cleanReason } from '../lib/station-delete';
import type { StationDetail } from '../types/station.types';
import type { StationEditPayload } from '../api/stations.api';

interface UseStationDetailResult {
  detail: StationDetail | null;
  loading: boolean;
  error: string;
  statusLoading: boolean;
  statusError: string;
  editLoading: boolean;
  editError: string;
  deleteLoading: boolean;
  deleteError: string;
  changeStatus: (newStatus: string) => Promise<boolean>;
  editDetails: (payload: StationEditPayload) => Promise<boolean>;
  removeStation: () => Promise<boolean>;
  moveToDeleted: (reason: string) => Promise<boolean>;
  refresh: () => void;
}

export function useStationDetail(stationId: string | null): UseStationDetailResult {
  const [detail, setDetail] = useState<StationDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [statusLoading, setStatusLoading] = useState(false);
  const [statusError, setStatusError] = useState('');
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const load = useCallback(async () => {
    if (!stationId) { setDetail(null); return; }
    setLoading(true);
    setError('');
    try {
      const data = await fetchStationDetail(stationId);
      setDetail(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load station');
    } finally {
      setLoading(false);
    }
  }, [stationId]);

  useEffect(() => { void load(); }, [load]);

  const changeStatus = useCallback(async (newStatus: string): Promise<boolean> => {
    if (!stationId) return false;
    setStatusLoading(true);
    setStatusError('');
    try {
      await updateStationStatus(stationId, newStatus);
      await load();
      setStatusLoading(false);
      return true;
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Failed to update status');
      setStatusLoading(false);
      return false;
    }
  }, [stationId, load]);

  const editDetails = useCallback(async (payload: StationEditPayload): Promise<boolean> => {
    if (!stationId) return false;
    setEditLoading(true);
    setEditError('');
    try {
      await updateStationDetails(stationId, payload);
      await load();
      setEditLoading(false);
      return true;
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Failed to update station');
      setEditLoading(false);
      return false;
    }
  }, [stationId, load]);

  const removeStation = useCallback(async (): Promise<boolean> => {
    if (!stationId) return false;
    setDeleteLoading(true);
    setDeleteError('');
    try {
      await deleteStation(stationId);
      setDeleteLoading(false);
      return true;
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Failed to delete station');
      setDeleteLoading(false);
      return false;
    }
  }, [stationId]);

  const moveToDeleted = useCallback(async (reason: string): Promise<boolean> => {
    if (!stationId) return false;
    setDeleteLoading(true);
    setDeleteError('');
    try {
      await moveStationToDeleted(stationId, cleanReason(reason));
      setDeleteLoading(false);
      return true;
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Failed to move station to deleted');
      setDeleteLoading(false);
      return false;
    }
  }, [stationId]);

  return {
    detail, loading, error,
    statusLoading, statusError, changeStatus,
    editLoading, editError, editDetails,
    deleteLoading, deleteError, removeStation, moveToDeleted,
    refresh: load,
  };
}
