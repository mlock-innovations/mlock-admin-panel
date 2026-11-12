'use client';

import { useEffect, useState } from 'react';
import FilterChips, { type ChipOption } from '@/components/shared/FilterChips';
import SearchInput from '@/components/shared/SearchInput';
import { Button } from '@/components/ui/button';
import type { UserFilters } from '../types/user.types';

// How long the search waits after the last keystroke before asking the server.
const SEARCH_DEBOUNCE_MS = 350;

const STATUS_OPTIONS: ChipOption<string>[] = [
  { value: '', label: 'All' },
  { value: 'active', label: 'Active', tone: 'success' },
  { value: 'suspended', label: 'Suspended', tone: 'danger' },
];

// Who the user is or what they have done. One at a time; clicking the selected chip again clears it.
const SEGMENT_OPTIONS: ChipOption<string>[] = [
  { value: 'active_booking', label: 'Active booking', tone: 'success' },
  { value: 'never_booked', label: 'Never booked' },
  { value: 'has_wallet_balance', label: 'Has wallet balance' },
  { value: 'new_this_week', label: 'New this week', tone: 'info' },
  { value: 'no_name', label: 'No name set', tone: 'warning' },
  { value: 'inactive_30d', label: 'Inactive 30+ days', tone: 'neutral' },
];

interface UsersFilterBarProps {
  /** The filters that are currently applied to the list. */
  filters: UserFilters;
  hasActive: boolean;
  /** Applies the given filters straight away and returns to page 1. */
  onApply: (updates: Partial<UserFilters>) => void;
  onClear: () => void;
}

// Status chips and a search box. Chips take effect immediately; the search waits for a short pause in typing.
export function UsersFilterBar({ filters, hasActive, onApply, onClear }: UsersFilterBarProps) {
  const [searchText, setSearchText] = useState(filters.search);

  useEffect(() => {
    const next = searchText.trim();
    if (next === filters.search) return;
    const timer = setTimeout(() => onApply({ search: next }), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchText, filters.search, onApply]);

  function clearAll() {
    setSearchText('');
    onClear();
  }

  return (
    <div className="grid gap-3 border-b border-border p-4">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <FilterChips ariaLabel="Filter users by status" options={STATUS_OPTIONS} value={filters.status} onChange={(status) => onApply({ status })} />
        <FilterChips
          ariaLabel="Filter users by activity"
          options={SEGMENT_OPTIONS}
          value={filters.segment}
          onChange={(segment) => onApply({ segment: segment === filters.segment ? '' : segment })}
        />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <SearchInput
          value={searchText}
          onChange={setSearchText}
          placeholder="Search by name, phone or email…"
          ariaLabel="Search users"
          className="min-w-56 max-w-md flex-1"
        />
        {hasActive || searchText !== '' ? (
          <Button type="button" variant="ghost" size="sm" onClick={clearAll}>
            Clear filters
          </Button>
        ) : null}
      </div>
    </div>
  );
}
