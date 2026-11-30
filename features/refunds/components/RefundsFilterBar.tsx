'use client';

import FilterChips from '@/components/shared/FilterChips';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { changeDateRange, type DateField } from '@/features/bookings/lib/booking-filters';
import type { RefundListFilters } from '../hooks/useRefundList';
import { STATUS_FILTER_OPTIONS } from '../lib/refund-status';

interface RefundsFilterBarProps {
  /** The filters that are currently applied to the list. */
  filters: RefundListFilters;
  hasActive: boolean;
  /** Applies the given filters straight away and returns to page 1. */
  onApply: (updates: Partial<RefundListFilters>) => void;
  onClear: () => void;
}

// Status chips and a date range. Everything takes effect immediately.
export function RefundsFilterBar({ filters, hasActive, onApply, onClear }: RefundsFilterBarProps) {
  function changeDate(field: DateField, value: string) {
    const range = changeDateRange({ fromDate: filters.fromDate, toDate: filters.toDate }, field, value);
    onApply({ fromDate: range.fromDate, toDate: range.toDate });
  }

  return (
    <div className="grid gap-3 border-b border-border p-4">
      <FilterChips ariaLabel="Filter refunds by status" options={STATUS_FILTER_OPTIONS} value={filters.status} onChange={(status) => onApply({ status })} />
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          From
          <Input type="date" aria-label="From date" value={filters.fromDate} onChange={(e) => changeDate('fromDate', e.target.value)} className="w-40" />
        </label>
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          To
          <Input type="date" aria-label="To date" value={filters.toDate} onChange={(e) => changeDate('toDate', e.target.value)} className="w-40" />
        </label>
        {hasActive ? (
          <Button type="button" variant="ghost" size="sm" onClick={onClear}>
            Clear filters
          </Button>
        ) : null}
      </div>
    </div>
  );
}
