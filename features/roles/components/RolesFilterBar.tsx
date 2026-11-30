'use client';

import FilterChips, { type ChipOption } from '@/components/shared/FilterChips';
import SearchInput from '@/components/shared/SearchInput';
import { Button } from '@/components/ui/button';
import type { RoleFilter, RoleFilterCounts } from '../lib/role-chips';

interface RolesFilterBarProps {
  counts: RoleFilterCounts;
  filter: RoleFilter;
  query: string;
  onFilterChange: (filter: RoleFilter) => void;
  onQueryChange: (query: string) => void;
  onClear: () => void;
}

// Chips with counts and a search box on one row. Both work on the list already in the browser, so they apply as you type.
export function RolesFilterBar({ counts, filter, query, onFilterChange, onQueryChange, onClear }: RolesFilterBarProps) {
  const options: ChipOption<RoleFilter>[] = [
    { value: 'all', label: 'All roles', count: counts.all },
    { value: 'system', label: 'System', count: counts.system },
    { value: 'full', label: 'Full access', count: counts.full, tone: 'warning' },
    { value: 'limited', label: 'Limited', count: counts.limited },
  ];
  const hasActive = filter !== 'all' || query.trim() !== '';

  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-border p-4">
      <FilterChips ariaLabel="Filter roles by kind" options={options} value={filter} onChange={onFilterChange} />
      <SearchInput value={query} onChange={onQueryChange} placeholder="Search roles…" ariaLabel="Search roles" className="ml-auto min-w-52 max-w-xs flex-1" />
      {hasActive ? (
        <Button type="button" variant="ghost" size="sm" onClick={onClear}>
          Clear filters
        </Button>
      ) : null}
    </div>
  );
}
