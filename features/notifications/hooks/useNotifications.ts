'use client';

import { useState, useEffect, useCallback } from 'react';
import { fetchNotifications } from '../api/notifications.api';
import type { Notification } from '../types/notification.types';
import { DEFAULT_PAGE_SIZE } from '@/utils/constants';

export function useNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(0);

  const load = useCallback(async (p: number) => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchNotifications(p);
      setNotifications(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(page); }, [page, load]);

  const channelCounts = notifications.reduce<Record<string, number>>((acc, n) => {
    acc[n.channel] = (acc[n.channel] ?? 0) + 1;
    return acc;
  }, {});

  return {
    notifications, loading, error, page, setPage,
    channelCounts, hasMore: notifications.length === DEFAULT_PAGE_SIZE,
    refresh: () => void load(page),
  };
}
