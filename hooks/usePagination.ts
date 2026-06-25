// ─── usePagination ────────────────────────────────────────────────────────────
// Reusable pagination state and helpers.
// Every data table in the admin panel uses this hook instead of
// managing page/totalPages/from/to calculations independently.
//
// Usage:
//   const pagination = usePagination({ total: 243, pageSize: 20 });
//   pagination.page          → current page index (0-based)
//   pagination.totalPages    → total number of pages
//   pagination.from          → first item number shown (1-based, for display)
//   pagination.to            → last item number shown (for display)
//   pagination.canPrev       → whether previous page exists
//   pagination.canNext       → whether next page exists
//   pagination.goNext()      → go to next page
//   pagination.goPrev()      → go to previous page
//   pagination.goToPage(n)   → jump to a specific page
//   pagination.reset()       → go back to page 0 (call when filters change)

import { useState, useCallback } from 'react';
import { DEFAULT_PAGE_SIZE } from '@/utils/constants';

interface UsePaginationOptions {
  total: number;
  pageSize?: number;
}

interface UsePaginationResult {
  page: number;
  pageSize: number;
  totalPages: number;
  from: number;
  to: number;
  canPrev: boolean;
  canNext: boolean;
  goNext: () => void;
  goPrev: () => void;
  goToPage: (page: number) => void;
  reset: () => void;
}

export function usePagination({
  total,
  pageSize = DEFAULT_PAGE_SIZE,
}: UsePaginationOptions): UsePaginationResult {
  const [page, setPage] = useState(0);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : page * pageSize + 1;
  const to = Math.min((page + 1) * pageSize, total);
  const canPrev = page > 0;
  const canNext = page < totalPages - 1;

  const goNext = useCallback(() => {
    setPage((p) => Math.min(totalPages - 1, p + 1));
  }, [totalPages]);

  const goPrev = useCallback(() => {
    setPage((p) => Math.max(0, p - 1));
  }, []);

  const goToPage = useCallback((target: number) => {
    setPage(Math.max(0, Math.min(totalPages - 1, target)));
  }, [totalPages]);

  const reset = useCallback(() => {
    setPage(0);
  }, []);

  return {
    page,
    pageSize,
    totalPages,
    from,
    to,
    canPrev,
    canNext,
    goNext,
    goPrev,
    goToPage,
    reset,
  };
}
