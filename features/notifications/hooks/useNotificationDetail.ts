'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchNotificationDetail } from '../api/notifications.api';
import type { Notification } from '../types/notification.types';

// Loads one notification by its id. `reload` fetches it again.
// If a slower, older request finishes after a newer one, its answer is ignored.
export function useNotificationDetail(notificationId: string | null) {
  const [notification, setNotification] = useState<Notification | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const requestCounter = useRef(0);

  const load = useCallback(async () => {
    if (!notificationId) {
      setNotification(null);
      return;
    }
    requestCounter.current += 1;
    const requestNumber = requestCounter.current;
    setLoading(true);
    setError('');
    try {
      const result = await fetchNotificationDetail(notificationId);
      if (requestNumber === requestCounter.current) setNotification(result);
    } catch (err) {
      if (requestNumber === requestCounter.current) {
        setError(err instanceof Error ? err.message : 'Failed to load notification');
      }
    } finally {
      if (requestNumber === requestCounter.current) setLoading(false);
    }
  }, [notificationId]);

  useEffect(() => {
    void load();
  }, [load]);

  return { notification, loading, error, reload: load };
}
