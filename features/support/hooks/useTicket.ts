'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchTicket } from '../api/support.api';
import type { Ticket } from '../types/support.types';

// One ticket in full. Mount it with key={ticketId} so each ticket starts clean.
export function useTicket(ticketId: string) {
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const latest = useRef(0);

  const load = useCallback(
    async (quiet: boolean) => {
      const id = ++latest.current;
      if (!quiet) setLoading(true);
      setError('');
      try {
        const result = await fetchTicket(ticketId);
        if (id !== latest.current) return;
        setTicket(result);
      } catch (err) {
        if (id !== latest.current) return;
        setError(err instanceof Error ? err.message : 'Failed to load this ticket');
      } finally {
        if (id === latest.current) setLoading(false);
      }
    },
    [ticketId],
  );

  useEffect(() => {
    void load(false);
  }, [load]);

  const reload = useCallback(() => load(true), [load]);
  const retry = useCallback(() => load(false), [load]);

  return { ticket, loading, error, reload, retry };
}
