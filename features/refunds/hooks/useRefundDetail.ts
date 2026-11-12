'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchRefundDetail } from '../api/refunds-panel.api';
import type { RefundDetail } from '../types/refund-detail.types';

// One refund's full record for the side panel. Opening a different refund ignores a slower earlier answer.
export function useRefundDetail(refundId: string) {
  const [detail, setDetail] = useState<RefundDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [loadedAt, setLoadedAt] = useState(() => new Date());
  const latest = useRef(0);

  const load = useCallback(async () => {
    const id = ++latest.current;
    setLoading(true);
    setError('');
    try {
      const data = await fetchRefundDetail(refundId);
      if (id !== latest.current) return;
      setDetail(data);
      setLoadedAt(new Date());
    } catch (err) {
      if (id !== latest.current) return;
      setError(err instanceof Error ? err.message : 'Failed to load refund');
    } finally {
      if (id === latest.current) setLoading(false);
    }
  }, [refundId]);

  useEffect(() => {
    void load();
  }, [load]);

  return { detail, loading, error, loadedAt, reload: load };
}
