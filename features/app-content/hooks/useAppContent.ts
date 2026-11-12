'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  fetchAppContent,
  saveSettings as saveSettingsApi,
  createFaq as createFaqApi,
  updateFaq as updateFaqApi,
  deleteFaq as deleteFaqApi,
  reorderFaqs,
  saveVersionPolicy as saveVersionPolicyApi,
} from '../api/app-content.api';
import type { AppFaq, AppSettings, FaqPayload, VersionPolicy } from '../types/app-content.types';

export function useAppContent() {
  const [faqs, setFaqs] = useState<AppFaq[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [versionPolicy, setVersionPolicy] = useState<VersionPolicy | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    setError('');
    try {
      const data = await fetchAppContent();
      setFaqs(data.faqs);
      setSettings(data.settings);
      setVersionPolicy(data.versionPolicy);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load app content');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  // Every change below is followed by a fresh load from the server, so the
  // screen always shows what is really saved. Errors are thrown to the caller.
  const saveSettings = useCallback(async (payload: Partial<AppSettings>) => {
    await saveSettingsApi(payload);
    await load(false);
  }, [load]);

  const saveVersionPolicy = useCallback(async (payload: VersionPolicy) => {
    await saveVersionPolicyApi(payload);
    await load(false);
  }, [load]);


  const createFaq = useCallback(async (payload: FaqPayload) => {
    await createFaqApi(payload);
    await load(false);
  }, [load]);

  const updateFaq = useCallback(async (faqId: string, payload: FaqPayload) => {
    await updateFaqApi(faqId, payload);
    await load(false);
  }, [load]);

  const deleteFaq = useCallback(async (faqId: string) => {
    await deleteFaqApi(faqId);
    await load(false);
  }, [load]);

  const moveFaq = useCallback(async (faqId: string, direction: -1 | 1) => {
    const ids = faqs.map((f) => f.id);
    const from = ids.indexOf(faqId);
    const to = from + direction;
    if (from < 0 || to < 0 || to >= ids.length) return;
    const moved = ids[from] as string;
    ids[from] = ids[to] as string;
    ids[to] = moved;
    await reorderFaqs(ids);
    await load(false);
  }, [faqs, load]);

  return { faqs, settings, versionPolicy, loading, error, saveSettings, saveVersionPolicy, createFaq, updateFaq, deleteFaq, moveFaq, refresh: load };
}
