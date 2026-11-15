'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchUserDues } from '../api/wallet.api';
import type { UserDuesData } from '../types/wallet.types';

// A user's outstanding charges. Loaded at page level because the stat card at the top
// (pending total) and the charges list further down both need the same answer.
export function useWalletDues(userId: string) {
  const [data, setData] = useState<UserDuesData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  // An answer that arrives for a previous user is ignored.
  const requestIdRef = useRef(0);

  const load = useCallback(async () => {
    if (userId === '') return;
    const requestId = ++requestIdRef.current;
    try {
      const result = await fetchUserDues(userId);
      if (requestId !== requestIdRef.current) return;
      setData(result);
      setError('');
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      setError(err instanceof Error ? err.message : 'Failed to load outstanding charges');
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    setLoading(true);
    setData(null);
    setError('');
    void load();
  }, [load]);

  // null while loading or after a failure, so nothing shows a made-up zero.
  const pendingTotalPaise = data === null ? null : data.pending_total_paise;

  return { data, loading, error, pendingTotalPaise, reload: load };
}
