'use client';

import { useState, useEffect, useCallback } from 'react';
import { fetchUsers } from '../api/users.api';
import { useFilters } from '@/hooks/useFilters';
import { usePagination } from '@/hooks/usePagination';
import type { User, UserFilters } from '../types/user.types';

// Rows per page. Small enough that the cards and the whole list fit on screen with the pagination bar in view, the same as Stations.
const USERS_PAGE_SIZE = 8;

const INITIAL_FILTERS: UserFilters = { search: '', status: '', segment: '' };

interface UseUsersOptions {
  /** How the list starts out ordered. Empty (the default) is the server's order: newest customers first. */
  initialSort?: string;
}

export function useUsers(options: UseUsersOptions = {}) {
  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  // When the list last finished loading. Used for "2 hrs ago" style wording.
  const [loadedAt, setLoadedAt] = useState<Date>(() => new Date());

  const filters = useFilters<UserFilters>(INITIAL_FILTERS);
  // How the list is ordered. It is not a filter, so it never makes the page look "filtered".
  const [sort, setSort] = useState(options.initialSort ?? '');
  const pagination = usePagination({ total, pageSize: USERS_PAGE_SIZE });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchUsers(filters.applied, pagination.page, pagination.pageSize, sort);
      setUsers(result.data);
      setTotal(result.total);
      setLoadedAt(new Date());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [filters.applied, pagination.page, pagination.pageSize, sort]);

  useEffect(() => { void load(); }, [load]);

  // Apply one or more filters straight away (chips, debounced search) and go back to page 1.
  const applyNow = filters.applyNow;
  const resetPage = pagination.reset;
  const applyFilters = useCallback((updates: Partial<UserFilters>) => {
    resetPage();
    applyNow(updates);
  }, [resetPage, applyNow]);

  // Changing the order starts again from page 1.
  const changeSort = useCallback((next: string) => {
    resetPage();
    setSort(next);
  }, [resetPage]);

  return { users, total, loading, error, filters, pagination, applyFilters, sort, changeSort, loadedAt, refresh: load };
}
