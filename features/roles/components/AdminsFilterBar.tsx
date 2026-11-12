'use client';

import FilterChips, { type ChipOption } from '@/components/shared/FilterChips';
import SearchInput from '@/components/shared/SearchInput';
import { Button } from '@/components/ui/button';
import type { AdminFilter, AdminFilterCounts } from '../lib/admin-people';

interface AdminsFilterBarProps {
  counts: AdminFilterCounts;
  filter: AdminFilter;
  query: string;
  onFilterChange: (filter: AdminFilter) => void;
  onQueryChange: (query: string) => void;
  onClear: () => void;
}

// Chips with counts and a search box on one row. Both work on the list already in the browser, so they apply as you type.
export function AdminsFilterBar({ counts, filter, query, onFilterChange, onQueryChange, onClear }: AdminsFilterBarProps) {
  const options: ChipOption<AdminFilter>[] = [
    { value: 'all', label: 'All admins', count: counts.all },
    { value: 'active', label: 'Active', count: counts.active },
    { value: 'suspended', label: 'Suspended', count: counts.suspended },
    { value: 'no_mfa', label: 'No authenticator', count: counts.no_mfa, tone: 'warning' },
    { value: 'full', label: 'Full access', count: counts.full, tone: 'warning' },
  ];
  const hasActive = filter !== 'all' || query.trim() !== '';

  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-border p-4">
      <FilterChips ariaLabel="Filter admins by status" options={options} value={filter} onChange={onFilterChange} />
      <SearchInput value={query} onChange={onQueryChange} placeholder="Search name, email or role…" ariaLabel="Search admins" className="ml-auto min-w-52 max-w-xs flex-1" />
      {hasActive ? (
        <Button type="button" variant="ghost" size="sm" onClick={onClear}>
          Clear filters
        </Button>
      ) : null}
    </div>
  );
}
