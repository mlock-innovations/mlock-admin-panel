'use client';

import { useState, useEffect, useCallback } from 'react';
import { fetchTemplates, createTemplate, deleteTemplate, TemplateApiError } from '../api/templates.api';
import type { NotificationTemplate, CreateTemplateInput } from '../types/template.types';

export type TemplateActionResult = { ok: true } | { ok: false; message: string; code: string | null };

interface UseTemplatesResult {
  templates: NotificationTemplate[];
  loading: boolean;
  error: string;
  creating: boolean;
  deletingId: string | null;
  saveTemplate: (input: CreateTemplateInput) => Promise<TemplateActionResult>;
  removeTemplate: (id: string) => Promise<TemplateActionResult>;
  refresh: () => void;
}

function sortTemplates(list: NotificationTemplate[]): NotificationTemplate[] {
  return [...list].sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
}

function failure(err: unknown, fallback: string): TemplateActionResult {
  if (err instanceof TemplateApiError) return { ok: false, message: err.message, code: err.code };
  return { ok: false, message: fallback, code: null };
}

export function useTemplates(): UseTemplatesResult {
  const [templates, setTemplates] = useState<NotificationTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchTemplates();
      setTemplates(sortTemplates(data));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load templates.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const saveTemplate = useCallback(async (input: CreateTemplateInput): Promise<TemplateActionResult> => {
    setCreating(true);
    try {
      const newTemplate = await createTemplate(input);
      setTemplates((prev) => sortTemplates([...prev, newTemplate]));
      return { ok: true };
    } catch (err) {
      return failure(err, 'Could not save the template.');
    } finally {
      setCreating(false);
    }
  }, []);

  const removeTemplate = useCallback(async (id: string): Promise<TemplateActionResult> => {
    setDeletingId(id);
    try {
      await deleteTemplate(id);
      setTemplates((prev) => prev.filter((t) => t.id !== id));
      return { ok: true };
    } catch (err) {
      return failure(err, 'Could not delete the template.');
    } finally {
      setDeletingId(null);
    }
  }, []);

  return { templates, loading, error, creating, deletingId, saveTemplate, removeTemplate, refresh: load };
}
