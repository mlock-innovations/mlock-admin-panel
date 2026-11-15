'use client';

import { useState, useEffect, useCallback } from 'react';
import { fetchBillingSettings, saveBillingSettings as saveBillingSettingsApi } from '../api/pricing.api';
import type { BillingSettings, BillingSettingsData } from '../types/pricing.types';

export function useBillingSettings() {
  const [data, setData] = useState<BillingSettingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setData(await fetchBillingSettings());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load billing timing');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  // Saves, then reloads so the card shows what is really stored. Errors go to the caller.
  const save = useCallback(async (payload: Partial<BillingSettings>) => {
    await saveBillingSettingsApi(payload);
    await load();
  }, [load]);

  return { data, loading, error, save, refresh: load };
}
