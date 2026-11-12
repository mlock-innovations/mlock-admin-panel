'use client';

import { useState, useEffect, useCallback } from 'react';
import { fetchPricing, createRule as createRuleApi, updateRule as updateRuleApi } from '../api/pricing.api';
import type { CreateRulePayload, PricingRule, PricingSizeOption, PricingStation, UpdateRulePayload } from '../types/pricing.types';

export function usePricing() {
  const [rules, setRules] = useState<PricingRule[]>([]);
  const [stations, setStations] = useState<PricingStation[]>([]);
  const [sizes, setSizes] = useState<PricingSizeOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    setError('');
    try {
      const data = await fetchPricing();
      setRules(data.rules);
      setStations(data.stations);
      setSizes(data.sizes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load pricing');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  // Every change is followed by a fresh load, so the screen always shows what is really saved.
  // Errors are thrown to the caller so the form can show the server's message.
  const createRule = useCallback(async (payload: CreateRulePayload) => {
    await createRuleApi(payload);
    await load(false);
  }, [load]);

  const updateRule = useCallback(async (ruleId: string, payload: UpdateRulePayload) => {
    await updateRuleApi(ruleId, payload);
    await load(false);
  }, [load]);

  return { rules, stations, sizes, loading, error, createRule, updateRule, refresh: load };
}
