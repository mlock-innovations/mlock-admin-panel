'use client';

import { useState, useEffect, useCallback } from 'react';
import { fetchUsers } from '../api/users.api';
import { useFilters } from '@/hooks/useFilters';
import { usePagination } from '@/hooks/usePagination';
import type { User, UserFilters } from '../types/user.types';

const INITIAL_FILTERS: UserFilters = { search: '' };

export function useUsers() {
  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const filters = useFilters<UserFilters>(INITIAL_FILTERS);
  const pagination = usePagination({ total });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchUsers(filters.applied, pagination.page, pagination.pageSize);
      setUsers(result.data);
      setTotal(result.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [filters.applied, pagination.page, pagination.pageSize]);

  useEffect(() => { void load(); }, [load]);

  const originalApply = filters.apply;
  filters.apply = useCallback(() => { pagination.reset(); originalApply(); }, [pagination, originalApply]);

  return { users, total, loading, error, filters, pagination, refresh: load };
}
