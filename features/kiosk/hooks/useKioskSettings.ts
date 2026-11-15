'use client';

import { useCallback, useEffect, useState } from 'react';
import { fetchKioskContent, updateKioskSettings } from '../api/kiosk.api';
import type { KioskIdleVideo, KioskSettings } from '../types/kiosk.types';

export function useKioskSettings() {
  const [settings, setSettings] = useState<KioskSettings | null>(null);
  const [video, setVideo] = useState<KioskIdleVideo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    setError('');
    try {
      const content = await fetchKioskContent();
      setSettings(content.settings);
      setVideo(content.video);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load kiosk settings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  // After a save the screen reloads from the server, so it always shows what is really saved. Errors go to the caller.
  const save = useCallback(async (payload: KioskSettings) => {
    await updateKioskSettings(payload);
    await load(false);
  }, [load]);

  return { settings, video, loading, error, save, refresh: load };
}
