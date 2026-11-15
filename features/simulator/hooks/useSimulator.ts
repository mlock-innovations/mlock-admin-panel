'use client';

import { useState, useEffect, useCallback } from 'react';
import { fetchSimulator, sendDoorAction } from '../api/simulator.api';
import type { DoorAction, SimulatorData } from '../types/simulator.types';

const REFRESH_MS = 3000;

export function useSimulator() {
  const [data, setData] = useState<SimulatorData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setData(await fetchSimulator());
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load the simulator');
    } finally {
      setLoading(false);
    }
  }, []);

  // Booking and door state change while an admin watches, so refresh every few seconds.
  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), REFRESH_MS);
    return () => clearInterval(timer);
  }, [load]);

  // Presses a button, then reloads so the page shows what really happened. Errors go to the caller.
  const act = useCallback(async (lockerId: string, action: DoorAction) => {
    await sendDoorAction(lockerId, action);
    await load();
  }, [load]);

  return { data, loading, error, act, refresh: load };
}
