'use client';

import { useState, useEffect, useCallback } from 'react';
import { fetchTemplates, createTemplate, deleteTemplate } from '../api/templates.api';
import type { NotificationTemplate, CreateTemplateInput } from '../types/template.types';

interface UseTemplatesResult {
  templates: NotificationTemplate[];
  loading: boolean;
  error: string;
  creating: boolean;
  create: (input: CreateTemplateInput) => Promise<boolean>;
  remove: (id: string) => Promise<boolean>;
  refresh: () => void;
}

export function useTemplates(): UseTemplatesResult {
  const [templates, setTemplates] = useState<NotificationTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchTemplates();
      setTemplates(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load templates');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const create = useCallback(async (input: CreateTemplateInput): Promise<boolean> => {
    setCreating(true);
    try {
      const newTemplate = await createTemplate(input);
      setTemplates((prev) => [...prev, newTemplate]);
      return true;
    } catch {
      return false;
    } finally {
      setCreating(false);
    }
  }, []);

  const remove = useCallback(async (id: string): Promise<boolean> => {
    try {
      await deleteTemplate(id);
      setTemplates((prev) => prev.filter((t) => t.id !== id));
      return true;
    } catch {
      return false;
    }
  }, []);

  return { templates, loading, error, creating, create, remove, refresh: load };
}
