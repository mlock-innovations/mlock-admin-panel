'use client';

import { useState, useEffect, useCallback } from 'react';
import { fetchStationsForLockers, fetchStationLockers } from '../api/lockers.api';
import type { StationOption, Locker } from '../types/locker.types';

interface UseLockersResult {
  stations: StationOption[];
  lockers: Locker[];
  selectedStationId: string;
  statusFilter: string;
  filteredLockers: Locker[];
  statusCounts: Record<string, number>;
  loadingStations: boolean;
  loadingLockers: boolean;
  error: string;
  setSelectedStationId: (id: string) => void;
  setStatusFilter: (status: string) => void;
  refresh: () => void;
}

export function useLockers(initialStationId: string | null = null): UseLockersResult {
  const [stations, setStations] = useState<StationOption[]>([]);
  const [lockers, setLockers] = useState<Locker[]>([]);
  const [selectedStationId, setSelectedStationId] = useState(initialStationId ?? '');
  const [statusFilter, setStatusFilter] = useState('');
  const [loadingStations, setLoadingStations] = useState(true);
  const [loadingLockers, setLoadingLockers] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchStationsForLockers()
      .then((data) => {
        setStations(data);
        if (data.length > 0) {
          setSelectedStationId((current) => (data.some((s) => s.id === current) ? current : data[0].id));
        }
      })
      .catch(() => setError('Failed to load stations'))
      .finally(() => setLoadingStations(false));
  }, []);

  const loadLockers = useCallback((stationId: string) => {
    if (!stationId) return;
    setLoadingLockers(true);
    setError('');
    fetchStationLockers(stationId)
      .then((data) => setLockers(data.lockers))
      .catch(() => setError('Failed to load lockers'))
      .finally(() => setLoadingLockers(false));
  }, []);

  useEffect(() => {
    if (selectedStationId) loadLockers(selectedStationId);
  }, [selectedStationId, loadLockers]);

  const filteredLockers = lockers.filter((l) => statusFilter ? l.status === statusFilter : true);
  const statusCounts = lockers.reduce<Record<string, number>>((acc, l) => {
    acc[l.status] = (acc[l.status] ?? 0) + 1;
    return acc;
  }, {});

  return {
    stations, lockers, selectedStationId, statusFilter,
    filteredLockers, statusCounts,
    loadingStations, loadingLockers, error,
    setSelectedStationId: (id) => { setSelectedStationId(id); setStatusFilter(''); },
    setStatusFilter,
    refresh: () => loadLockers(selectedStationId),
  };
}
