'use client';

import { useCallback, useEffect, useState } from 'react';
import { fetchCatalogue } from '../api/roles.api';
import type { CataloguedResource } from '../lib/role-editor';

/** The areas and actions a role can be given, as the backend enforces them. Loaded once. */
export function useCatalogue() {
  const [resources, setResources] = useState<CataloguedResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const catalogue = await fetchCatalogue();
      setResources(catalogue.resources);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load the list of permissions');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  return { resources, loading, error, refresh: load };
}
