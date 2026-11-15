'use client';

import FilterChips, { type ChipOption } from '@/components/shared/FilterChips';
import SearchInput from '@/components/shared/SearchInput';
import { Button } from '@/components/ui/button';
import type { InviteFilter, InviteFilterCounts } from '../lib/invite-people';

interface InvitesFilterBarProps {
  counts: InviteFilterCounts;
  filter: InviteFilter;
  query: string;
  onFilterChange: (filter: InviteFilter) => void;
  onQueryChange: (query: string) => void;
  onClear: () => void;
}

// Chips with counts and a search box on one row. Both work on the list already in the browser, so they apply as you type.
export function InvitesFilterBar({ counts, filter, query, onFilterChange, onQueryChange, onClear }: InvitesFilterBarProps) {
  const options: ChipOption<InviteFilter>[] = [
    { value: 'all', label: 'All invitations', count: counts.all },
    { value: 'pending', label: 'Pending', count: counts.pending },
    { value: 'accepted', label: 'Accepted', count: counts.accepted },
    { value: 'expired', label: 'Expired', count: counts.expired, tone: 'warning' },
    { value: 'revoked', label: 'Revoked', count: counts.revoked },
  ];
  const hasActive = filter !== 'all' || query.trim() !== '';

  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-border p-4">
      <FilterChips ariaLabel="Filter invitations by status" options={options} value={filter} onChange={onFilterChange} />
      <SearchInput value={query} onChange={onQueryChange} placeholder="Search email, role or sender…" ariaLabel="Search invitations" className="ml-auto min-w-52 max-w-xs flex-1" />
      {hasActive ? (
        <Button type="button" variant="ghost" size="sm" onClick={onClear}>
          Clear filters
        </Button>
      ) : null}
    </div>
  );
}
