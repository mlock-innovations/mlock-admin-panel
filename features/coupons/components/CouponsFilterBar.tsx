'use client';

import FilterChips from '@/components/shared/FilterChips';
import SearchInput from '@/components/shared/SearchInput';
import { Button } from '@/components/ui/button';
import type { CouponChip, CouponStatusFilter } from '../lib/coupon-list';

interface CouponsFilterBarProps {
  chips: CouponChip[];
  status: CouponStatusFilter;
  query: string;
  onStatusChange: (status: CouponStatusFilter) => void;
  onQueryChange: (query: string) => void;
  onClear: () => void;
}

// Status chips with counts, and a search box for the code or description.
// Both work on the list already in the browser, so they take effect as you type.
export function CouponsFilterBar({ chips, status, query, onStatusChange, onQueryChange, onClear }: CouponsFilterBarProps) {
  const hasActive = status !== '' || query.trim() !== '';

  return (
    <div className="grid gap-3 border-b border-border p-4">
      <FilterChips ariaLabel="Filter coupons by status" options={chips} value={status} onChange={onStatusChange} />
      <div className="flex flex-wrap items-center gap-3">
        <SearchInput
          value={query}
          onChange={onQueryChange}
          placeholder="Search by code or description…"
          ariaLabel="Search coupons"
          className="min-w-56 max-w-md flex-1"
        />
        {hasActive ? (
          <Button type="button" variant="ghost" size="sm" onClick={onClear}>
            Clear filters
          </Button>
        ) : null}
      </div>
    </div>
  );
}
