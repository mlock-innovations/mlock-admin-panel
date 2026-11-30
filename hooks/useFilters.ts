// ─── useFilters ───────────────────────────────────────────────────────────────
// Reusable filter state with pending/applied two-stage pattern.
//
// Why two stages? The user edits filters in the UI (pending) but they only
// take effect when they click Apply. This prevents a fetch on every keystroke.
//
// Usage:
//   const filters = useFilters({ status: '', search: '', fromDate: '', toDate: '' });
//   filters.pending          → current values in the UI inputs (not yet applied)
//   filters.applied          → values that are actually used for fetching
//   filters.setPending(key, value) → update a single pending filter field
//   filters.apply()          → copy pending → applied (triggers data refetch)
//   filters.clear()          → reset everything to initial values
//   filters.hasActive        → true if any applied filter is non-empty
//
// Generic T lets each feature define its own filter shape:
//   useFilters<BookingFilters>({ status: '', search: '', fromDate: '', toDate: '' })
//   useFilters<UserFilters>({ search: '', role: '' })
import { useState, useCallback } from 'react';
interface UseFiltersResult<T> {
  pending: T;
  applied: T;
  setPending: (key: keyof T, value: string) => void;
  setPendingMultiple: (updates: Partial<T>) => void;
  apply: () => void;
  applyNow: (updates: Partial<T>) => void;
  clear: () => void;
  hasActive: boolean;
}
export function useFilters<T extends Record<string, unknown>>(
  initialValues: T
): UseFiltersResult<T> {
  const [pending, setPendingState] = useState<T>(initialValues);
  const [applied, setApplied] = useState<T>(initialValues);
  const setPending = useCallback((key: keyof T, value: string) => {
    setPendingState((prev) => ({ ...prev, [key]: value }));
  }, []);
  const setPendingMultiple = useCallback((updates: Partial<T>) => {
    setPendingState((prev) => ({ ...prev, ...updates }));
  }, []);
  const apply = useCallback(() => {
    setApplied({ ...pending });
  }, [pending]);
  // Sets and applies in one step, for controls that should take effect straight away (chips, date pickers).
  const applyNow = useCallback((updates: Partial<T>) => {
    setPendingState((prev) => ({ ...prev, ...updates }));
    setApplied((prev) => ({ ...prev, ...updates }));
  }, []);
  const clear = useCallback(() => {
    setPendingState(initialValues);
    setApplied(initialValues);
  }, [initialValues]);
  const hasActive = Object.values(applied).some(
    (v) => typeof v === 'string' && v.trim() !== ''
  );
  return {
    pending,
    applied,
    setPending,
    setPendingMultiple,
    apply,
    applyNow,
    clear,
    hasActive,
  };
}
