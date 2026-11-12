'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { fetchNotificationHistory } from '../api/notifications.api';
import { useFilters } from '@/hooks/useFilters';
import { usePagination } from '@/hooks/usePagination';
import type { Notification, NotificationFilters } from '../types/notification.types';

// Rows per page. Seven, so the table and its pagination bar fit on screen below the summary cards.
const NOTIFICATIONS_PAGE_SIZE = 7;

const INITIAL_FILTERS: NotificationFilters = { channel: '', status: '', fromDate: '', toDate: '', search: '' };

// Loads the History list for the current filters and page. If an older request finishes after a
// newer one (quick typing in the search box), its answer is thrown away so the table never goes stale.
export function useNotificationHistory() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const latestRequest = useRef(0);

  const filters = useFilters<NotificationFilters>(INITIAL_FILTERS);
  const pagination = usePagination({ total, pageSize: NOTIFICATIONS_PAGE_SIZE });

  const load = useCallback(async () => {
    const requestId = latestRequest.current + 1;
    latestRequest.current = requestId;
    setLoading(true);
    setError('');
    try {
      const result = await fetchNotificationHistory(filters.applied, pagination.page, pagination.pageSize);
      if (requestId !== latestRequest.current) return;
      setNotifications(result.data);
      setTotal(result.total);
    } catch (err) {
      if (requestId !== latestRequest.current) return;
      setError(err instanceof Error ? err.message : 'Failed to load notifications');
    } finally {
      if (requestId === latestRequest.current) setLoading(false);
    }
  }, [filters.applied, pagination.page, pagination.pageSize]);

  useEffect(() => { void load(); }, [load]);

  // Apply one or more filters straight away (chips, dates, debounced search) and go back to page 1.
  const applyNow = filters.applyNow;
  const resetPage = pagination.reset;
  const applyFilters = useCallback((updates: Partial<NotificationFilters>) => {
    resetPage();
    applyNow(updates);
  }, [resetPage, applyNow]);

  return { notifications, total, loading, error, filters, pagination, applyFilters, refresh: load };
}
