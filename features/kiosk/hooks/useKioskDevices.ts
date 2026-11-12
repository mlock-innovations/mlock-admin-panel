'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useAdmin } from '@/lib/admin-context';
import { permissionsAllow } from '@/lib/page-access';
import { fetchKioskDevices } from '../api/kiosk.api';
import { startDevicesPolling, type DevicesPoller } from '../lib/kiosk-devices-poller';
import type { KioskDevicesResult, KioskDeviceStatus, KioskRestartSummary } from '../types/kiosk.types';

const REFRESH_EVERY_MS = 15_000;

type KioskList = Extract<KioskDevicesResult, { kind: 'ok' }> & { receivedAt: number };

export type KioskDevicesState =
  | { phase: 'loading' }
  /** The admin may change the kiosk settings but is not allowed to see the kiosk list. */
  | { phase: 'no-access' }
  | { phase: 'failed'; message: string }
  /**
   * `refreshProblem` is not empty when the last refresh failed: the list shown is then the last good one.
   * `receivedAt` is when the list arrived (milliseconds), so "seen 4 minutes ago" is measured from then.
   */
  | { phase: 'ready'; devices: KioskDeviceStatus[]; restartNumber: number; summary: KioskRestartSummary; receivedAt: number; refreshProblem: string };

/** Which kiosks have restarted, refreshed every 15 seconds while the Kiosk page is open. */
export function useKioskDevices() {
  const { admin } = useAdmin();
  // null while the admin is still loading, so nothing is asked and nothing flashes up for the wrong person.
  const mayRead = admin ? permissionsAllow(admin.permissions, 'hardware', 'read') : null;

  const pollerRef = useRef<DevicesPoller | null>(null);
  const [list, setList] = useState<KioskList | null>(null);
  const [problem, setProblem] = useState('');
  const [refused, setRefused] = useState(false);

  useEffect(() => {
    if (mayRead !== true) return;
    const poller = startDevicesPolling({
      load: fetchKioskDevices,
      intervalMs: REFRESH_EVERY_MS,
      onResult: (result) => {
        if (result.kind === 'ok') {
          setList({ ...result, receivedAt: Date.now() });
          setProblem('');
          setRefused(false);
        } else if (result.kind === 'no-access') {
          setRefused(true);
        } else {
          setProblem(result.message);
        }
      },
    });
    pollerRef.current = poller;
    return () => {
      poller.stop();
      pollerRef.current = null;
    };
  }, [mayRead]);

  /** Asks again now. Call it right after a restart was requested. */
  const refresh = useCallback(() => {
    pollerRef.current?.refresh();
  }, []);

  let state: KioskDevicesState;
  if (mayRead === false || refused) {
    state = { phase: 'no-access' };
  } else if (list !== null) {
    state = { phase: 'ready', devices: list.devices, restartNumber: list.restartNumber, summary: list.summary, receivedAt: list.receivedAt, refreshProblem: problem };
  } else if (problem !== '') {
    state = { phase: 'failed', message: problem };
  } else {
    state = { phase: 'loading' };
  }

  return { state, refresh };
}
