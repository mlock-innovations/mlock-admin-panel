// ─── useBookingDetail ─────────────────────────────────────────────────────────
// Manages a single booking's detail panel: fetching detail and all actions.
// BookingDetailPanel uses this hook.

import { useState, useEffect, useCallback } from 'react';
import {
  fetchBookingDetail,
  cancelBooking,
  forceCompleteBooking,
  forceUnlockBooking,
  reassignBookingLocker,
  resolveDoorOpenBooking,
} from '../api/bookings.api';
import type {
  BookingWithEvents,
  CancelBookingPayload,
  ForceCompletePayload,
  ForceUnlockPayload,
  ReassignLockerPayload,
  ResolveDoorOpenPayload,
  ResolveDoorOpenResult,
} from '../types/booking.types';

interface UseBookingDetailResult {
  detail: BookingWithEvents | null;
  loading: boolean;
  error: string;
  /** Fetches the booking again without clearing what is on screen. */
  reload: () => void;
  actionLoading: boolean;
  actionError: string;
  cancel: (payload: CancelBookingPayload) => Promise<boolean>;
  forceComplete: (payload: ForceCompletePayload) => Promise<boolean>;
  forceUnlock: (payload: ForceUnlockPayload) => Promise<boolean>;
  reassign: (payload: ReassignLockerPayload) => Promise<boolean>;
  resolveDoorOpen: (payload: ResolveDoorOpenPayload) => Promise<boolean>;
  resolveResult: ResolveDoorOpenResult | null;
  clearActionError: () => void;
}

export function useBookingDetail(
  bookingId: string | null
): UseBookingDetailResult {
  const [detail, setDetail] = useState<BookingWithEvents | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState('');
  const [resolveResult, setResolveResult] = useState<ResolveDoorOpenResult | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!bookingId) {
      setDetail(null);
      return;
    }
    setLoading(true);
    setError('');
    fetchBookingDetail(bookingId)
      .then((d) => { setDetail(d); setLoading(false); })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Failed to load booking');
        setLoading(false);
      });
  }, [bookingId, reloadKey]);

  const runAction = useCallback(async (
    action: () => Promise<void>
  ): Promise<boolean> => {
    setActionLoading(true);
    setActionError('');
    try {
      await action();
      setActionLoading(false);
      return true;
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Action failed');
      setActionLoading(false);
      return false;
    }
  }, []);

  const cancel = useCallback((payload: CancelBookingPayload) =>
    runAction(() => cancelBooking(bookingId!, payload)),
  [bookingId, runAction]);

  const forceComplete = useCallback((payload: ForceCompletePayload) =>
    runAction(() => forceCompleteBooking(bookingId!, payload)),
  [bookingId, runAction]);

  const forceUnlock = useCallback((payload: ForceUnlockPayload) =>
    runAction(() => forceUnlockBooking(bookingId!, payload)),
  [bookingId, runAction]);

  const reassign = useCallback((payload: ReassignLockerPayload) =>
    runAction(() => reassignBookingLocker(bookingId!, payload)),
  [bookingId, runAction]);

  const resolveDoorOpen = useCallback((payload: ResolveDoorOpenPayload) =>
    runAction(async () => {
      const result = await resolveDoorOpenBooking(bookingId!, payload);
      setResolveResult(result);
    }),
  [bookingId, runAction]);

  const clearActionError = useCallback(() => setActionError(''), []);

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  return {
    detail,
    loading,
    error,
    reload,
    actionLoading,
    actionError,
    cancel,
    forceComplete,
    forceUnlock,
    reassign,
    resolveDoorOpen,
    resolveResult,
    clearActionError,
  };
}
