'use client';

import FilterChips, { type ChipOption } from '@/components/shared/FilterChips';
import SearchInput from '@/components/shared/SearchInput';
import { Button } from '@/components/ui/button';
import type { RowCounts, RowFilter } from '../lib/pricing-matrix';

interface PricingFilterBarProps {
  counts: RowCounts;
  filter: RowFilter;
  query: string;
  onFilterChange: (filter: RowFilter) => void;
  onQueryChange: (query: string) => void;
  onClear: () => void;
}

// Chips with counts and a station search on one row. Both work on the list already in the browser,
// so they apply as you type.
export function PricingFilterBar({ counts, filter, query, onFilterChange, onQueryChange, onClear }: PricingFilterBarProps) {
  const options: ChipOption<RowFilter>[] = [
    { value: 'all', label: 'All stations', count: counts.all },
    { value: 'custom', label: 'With own prices', count: counts.custom },
    { value: 'defaults', label: 'Default prices only', count: counts.defaults },
  ];
  const hasActive = filter !== 'all' || query.trim() !== '';

  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-border p-4">
      <FilterChips ariaLabel="Filter stations by price type" options={options} value={filter} onChange={onFilterChange} />
      <SearchInput
        value={query}
        onChange={onQueryChange}
        placeholder="Search stations…"
        ariaLabel="Search stations"
        className="ml-auto min-w-52 max-w-xs flex-1"
      />
      {hasActive ? (
        <Button type="button" variant="ghost" size="sm" onClick={onClear}>
          Clear filters
        </Button>
      ) : null}
    </div>
  );
}
