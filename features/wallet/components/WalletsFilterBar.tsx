'use client';

import { useEffect, useState } from 'react';
import FilterChips, { type ChipOption } from '@/components/shared/FilterChips';
import SearchInput from '@/components/shared/SearchInput';
import { Button } from '@/components/ui/button';
import type { UserFilters } from '../../users/types/user.types';
import { WALLET_SORT_OPTIONS } from '../lib/wallet-sort';

// How long the search waits after the last keystroke before asking the server.
const SEARCH_DEBOUNCE_MS = 350;

const STATUS_OPTIONS: ChipOption<string>[] = [
  { value: '', label: 'All' },
  { value: 'active', label: 'Active', tone: 'success' },
  { value: 'suspended', label: 'Suspended', tone: 'danger' },
];

// The server's name for "customers whose wallet is not empty".
const HAS_BALANCE_SEGMENT = 'has_wallet_balance';

const BALANCE_OPTIONS: ChipOption<string>[] = [{ value: HAS_BALANCE_SEGMENT, label: 'Has wallet balance', tone: 'info' }];

const SORT_OPTIONS: ChipOption<string>[] = WALLET_SORT_OPTIONS.map((option) => ({ value: option.value, label: option.label }));

interface WalletsFilterBarProps {
  /** The filters that are currently applied to the list. */
  filters: UserFilters;
  hasActive: boolean;
  /** Applies the given filters straight away and returns to page 1. */
  onApply: (updates: Partial<UserFilters>) => void;
  onClear: () => void;
  /** How the list is ordered: one of the names in wallet-sort. */
  sort: string;
  onSortChange: (sort: string) => void;
}

// Status chips, a "has balance" chip and a search box. Chips take effect immediately;
// the search waits for a short pause in typing.
export function WalletsFilterBar({ filters, hasActive, onApply, onClear, sort, onSortChange }: WalletsFilterBarProps) {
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
        <FilterChips ariaLabel="Filter customers by status" options={STATUS_OPTIONS} value={filters.status} onChange={(status) => onApply({ status })} />
        <FilterChips
          ariaLabel="Filter customers by wallet"
          options={BALANCE_OPTIONS}
          value={filters.segment}
          onChange={(segment) => onApply({ segment: segment === filters.segment ? '' : segment })}
        />
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">Sort by</span>
          <FilterChips
            ariaLabel="Sort customers"
            options={SORT_OPTIONS}
            value={sort}
            onChange={(next) => {
              if (next !== sort) onSortChange(next);
            }}
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <SearchInput
          value={searchText}
          onChange={setSearchText}
          placeholder="Search by name, phone or email…"
          ariaLabel="Search customers"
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
