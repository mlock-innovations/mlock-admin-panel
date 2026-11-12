'use client';

import { useCallback, useRef, useState } from 'react';
import { fetchWalletPage } from '../api/wallet.api';
import { isWalletNotFound } from '../lib/wallet-errors';
import { appendLedgerPage, refreshLedger } from '../lib/wallet-ledger';
import { hasMoreTransactions } from '../lib/wallet-transactions';
import type { WalletData } from '../types/wallet.types';

function messageOf(err: unknown, fallback: string): string {
  return err instanceof Error ? err.message : fallback;
}

// Holds one user's wallet and its transactions, one page at a time.
// All the rules for combining pages live in lib/wallet-ledger.ts; this hook only sequences the calls.
export function useWalletLedger() {
  const [data, setData] = useState<WalletData | null>(null);
  const [loadedUserId, setLoadedUserId] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [loadMoreError, setLoadMoreError] = useState('');
  const [refreshError, setRefreshError] = useState('');
  // True when the customer has no wallet yet (a normal state, not a failure).
  const [noWallet, setNoWallet] = useState(false);

  // Every lookup gets a new number. A response that comes back for an older lookup is ignored,
  // so a slow answer for user A can never overwrite the screen after the admin moved on to user B.
  const requestIdRef = useRef(0);
  const loadMoreInFlightRef = useRef(false);
  // Mirrors of the latest values, so callbacks never work from a stale copy.
  const dataRef = useRef<WalletData | null>(null);
  const userIdRef = useRef('');

  const commit = useCallback((userId: string, next: WalletData | null) => {
    dataRef.current = next;
    userIdRef.current = userId;
    setData(next);
    setLoadedUserId(userId);
  }, []);

  const lookup = useCallback(
    async (userId: string) => {
      const id = userId.trim();
      if (id === '') return;
      const requestId = ++requestIdRef.current;
      loadMoreInFlightRef.current = false;
      setLoading(true);
      setLoadingMore(false);
      setError('');
      setLoadMoreError('');
      setRefreshError('');
      setNoWallet(false);
      try {
        const page = await fetchWalletPage(id, 0);
        if (requestId !== requestIdRef.current) return;
        commit(id, page);
      } catch (err) {
        if (requestId !== requestIdRef.current) return;
        commit('', null);
        if (isWalletNotFound(err)) setNoWallet(true);
        else setError(messageOf(err, 'Failed to load wallet'));
      } finally {
        if (requestId === requestIdRef.current) setLoading(false);
      }
    },
    [commit],
  );

  const loadMore = useCallback(async () => {
    const current = dataRef.current;
    if (current === null || loadMoreInFlightRef.current) return;
    if (!hasMoreTransactions(current.transactions.length, current.total)) return;

    const requestId = requestIdRef.current;
    const userId = userIdRef.current;
    loadMoreInFlightRef.current = true;
    setLoadingMore(true);
    setLoadMoreError('');
    try {
      const page = await fetchWalletPage(userId, current.transactions.length);
      if (requestId !== requestIdRef.current) return;
      const latest = dataRef.current;
      if (latest === null) return;
      commit(userId, appendLedgerPage(latest, page));
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      setLoadMoreError(messageOf(err, 'Could not load more transactions'));
    } finally {
      if (requestId === requestIdRef.current) {
        loadMoreInFlightRef.current = false;
        setLoadingMore(false);
      }
    }
  }, [commit]);

  // Refreshes in place with no spinner, so a success message on the page is not wiped out.
  const reload = useCallback(async () => {
    const userId = userIdRef.current;
    if (userId === '') return;
    const requestId = requestIdRef.current;
    try {
      const fresh = await fetchWalletPage(userId, 0);
      if (requestId !== requestIdRef.current) return;
      const latest = dataRef.current;
      if (latest === null) return;
      commit(userId, refreshLedger(latest, fresh));
      setRefreshError('');
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      setRefreshError(messageOf(err, 'Could not refresh the wallet'));
    }
  }, [commit]);

  const hasMore = data !== null && hasMoreTransactions(data.transactions.length, data.total);

  return { data, loadedUserId, loading, loadingMore, error, loadMoreError, refreshError, noWallet, hasMore, lookup, loadMore, reload };
}
