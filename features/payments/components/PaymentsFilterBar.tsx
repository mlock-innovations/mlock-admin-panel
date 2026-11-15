'use client';

import { useEffect, useState } from 'react';
import FilterChips, { type ChipOption } from '@/components/shared/FilterChips';
import SearchInput from '@/components/shared/SearchInput';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PAYMENT_STATUSES } from '@/utils/constants';
import { buildStatusChips, changeDateRange, type DateField } from '@/features/bookings/lib/booking-filters';
import { paymentStatusTone } from '../lib/payment-display';
import type { PaymentFilters } from '../types/payment.types';

// How long the search waits after the last keystroke before asking the server.
const SEARCH_DEBOUNCE_MS = 350;

const STATUS_OPTIONS: ChipOption<string>[] = buildStatusChips(PAYMENT_STATUSES).map((chip) =>
  chip.value === '' ? chip : { ...chip, tone: paymentStatusTone(chip.value) },
);

interface PaymentsFilterBarProps {
  /** The filters that are currently applied to the list. */
  filters: PaymentFilters;
  hasActive: boolean;
  /** Applies the given filters straight away and returns to page 1. */
  onApply: (updates: Partial<PaymentFilters>) => void;
  onClear: () => void;
}

// Status chips, search and a date range. Chips and dates take effect immediately; the search waits for a short pause in typing.
export function PaymentsFilterBar({ filters, hasActive, onApply, onClear }: PaymentsFilterBarProps) {
  const [searchText, setSearchText] = useState(filters.search);

  useEffect(() => {
    const next = searchText.trim();
    if (next === filters.search) return;
    const timer = setTimeout(() => onApply({ search: next }), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchText, filters.search, onApply]);

  function changeDate(field: DateField, value: string) {
    const range = changeDateRange({ fromDate: filters.fromDate, toDate: filters.toDate }, field, value);
    onApply({ fromDate: range.fromDate, toDate: range.toDate });
  }

  function clearAll() {
    setSearchText('');
    onClear();
  }

  return (
    <div className="grid gap-3 border-b border-border p-4">
      <FilterChips ariaLabel="Filter payments by status" options={STATUS_OPTIONS} value={filters.status} onChange={(status) => onApply({ status })} />
      <div className="flex flex-wrap items-center gap-3">
        <SearchInput
          value={searchText}
          onChange={setSearchText}
          placeholder="Search customer, phone, invoice or Razorpay id…"
          ariaLabel="Search payments"
          className="min-w-56 max-w-md flex-1"
        />
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          From
          <Input type="date" aria-label="From date" value={filters.fromDate} onChange={(e) => changeDate('fromDate', e.target.value)} className="w-40" />
        </label>
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          To
          <Input type="date" aria-label="To date" value={filters.toDate} onChange={(e) => changeDate('toDate', e.target.value)} className="w-40" />
        </label>
        {hasActive || searchText !== '' ? (
          <Button type="button" variant="ghost" size="sm" onClick={clearAll}>
            Clear filters
          </Button>
        ) : null}
      </div>
    </div>
  );
}
