'use client';

import { useEffect, useState } from 'react';
import { fetchAlertSummary } from '../api/alerts.api';
import { alertBadge, type AlertBadge } from '../lib/alert-summary';

export const ALERT_BADGE_REFRESH_MS = 60_000;

// The count shown next to Alerts in the sidebar. It refreshes once a minute while enabled.
// A failed refresh keeps the last number, so a short outage never puts an error in the menu.
export function useAlertBadge(enabled: boolean): AlertBadge | null {
  const [badge, setBadge] = useState<AlertBadge | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;

    async function load(): Promise<void> {
      try {
        const summary = await fetchAlertSummary();
        if (!cancelled) setBadge(alertBadge(summary));
      } catch {
        // Keep showing the last known number.
      }
    }

    void load();
    const timer = setInterval(() => void load(), ALERT_BADGE_REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [enabled]);

  return enabled ? badge : null;
}
