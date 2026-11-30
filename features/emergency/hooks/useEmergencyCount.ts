'use client';

import { useEffect, useState } from 'react';
import { fetchEmergencyStatus } from '../api/emergency.api';

export const EMERGENCY_COUNT_REFRESH_MS = 60_000;

// How many stations are in emergency mode, for the sidebar. It refreshes once a minute and whenever `refreshKey`
// changes (the shell passes the page path, so the number is fresh after the admin leaves the Emergency page).
// A failed refresh keeps the last number, so a short outage never puts an error in the menu.
export function useEmergencyCount(enabled: boolean, refreshKey: string): number {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;

    async function load(): Promise<void> {
      try {
        const stations = await fetchEmergencyStatus();
        if (!cancelled) setCount(stations.filter((s) => s.is_emergency).length);
      } catch {
        // Keep showing the last known number.
      }
    }

    void load();
    const timer = setInterval(() => void load(), EMERGENCY_COUNT_REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [enabled, refreshKey]);

  return enabled ? count : 0;
}
