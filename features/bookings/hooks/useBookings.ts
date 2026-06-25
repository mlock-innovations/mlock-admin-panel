// ─── useBookings ──────────────────────────────────────────────────────────────
// Manages the bookings list: fetching, filtering, and pagination.
// The BookingsView component uses this hook — it never calls fetch directly.

import { useState, useEffect, useCallback } from 'react';
import { fetchBookings } from '../api/bookings.api';
import { useFilters } from '@/hooks/useFilters';
import { usePagination } from '@/hooks/usePagination';
import type { Booking, BookingFilters } from '../types/booking.types';

const INITIAL_FILTERS: BookingFilters = {
  status: '',
  fromDate: '',
  toDate: '',
  search: '',
};

interface UseBookingsResult {
  // Data
  bookings: Booking[];
  total: number;
  // Loading states
  loading: boolean;
  error: string;
  // Filters
  filters: ReturnType<typeof useFilters<BookingFilters>>;
  // Pagination
  pagination: ReturnType<typeof usePagination>;
  // Actions
  refresh: () => void;
}

export function useBookings(): UseBookingsResult {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const filters = useFilters<BookingFilters>(INITIAL_FILTERS);
  const pagination = usePagination({ total });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchBookings(
        filters.applied,
        pagination.page,
        pagination.pageSize
      );
      setBookings(result.data);
      setTotal(result.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  }, [filters.applied, pagination.page, pagination.pageSize]);

  // Reload when applied filters or page changes
  useEffect(() => {
    void load();
  }, [load]);

  // Reset to page 0 when filters are applied
  const originalApply = filters.apply;
  const applyAndReset = useCallback(() => {
    pagination.reset();
    originalApply();
  }, [pagination, originalApply]);

  // Patch the apply function to also reset pagination
  filters.apply = applyAndReset;

  return {
    bookings,
    total,
    loading,
    error,
    filters,
    pagination,
    refresh: load,
  };
}
