'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import FilterChips from '@/components/shared/FilterChips';
import SearchInput from '@/components/shared/SearchInput';
import { Button } from '@/components/ui/button';
import { ASSIGNMENT_FILTER_OPTIONS, PRIORITY_FILTER_OPTIONS, buildStatusTabs } from '../lib/support-display';
import { isDefaultView, type SupportFilters } from '../lib/support-query';
import type { TicketSummary } from '../types/support.types';

const SEARCH_DELAY_MS = 300;

// The search box waits until typing pauses. To empty it from outside, the parent gives it a new key.
function SupportSearchBox({ initial, onCommit }: { initial: string; onCommit: (search: string) => void }) {
  const [text, setText] = useState(initial);
  const committed = useRef(initial);

  useEffect(() => {
    const timer = setTimeout(() => {
      const next = text.trim();
      if (next === committed.current) return;
      committed.current = next;
      onCommit(next);
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text, onCommit]);

  return (
    <SearchInput value={text} onChange={setText} placeholder="Search subject, customer, phone, invoice" ariaLabel="Search support tickets" className="w-full sm:w-96" />
  );
}

interface SupportFilterBarProps {
  filters: SupportFilters;
  summary: TicketSummary | null;
  total: number;
  /** Changes when the filters are cleared, so the search box empties itself. */
  searchKey: number;
  onApply: (updates: Partial<SupportFilters>) => void;
  onClear: () => void;
}

// Search on top, status tabs below, then priority and assignment chips. Everything takes effect at once.
export function SupportFilterBar({ filters, summary, total, searchKey, onApply, onClear }: SupportFilterBarProps) {
  const commitSearch = useCallback((search: string) => onApply({ search }), [onApply]);

  return (
    <div className="space-y-3 border-b border-border p-4">
      <div className="flex flex-wrap items-center gap-3">
        <SupportSearchBox key={searchKey} initial={filters.search} onCommit={commitSearch} />
        {isDefaultView(filters) ? null : (
          <Button type="button" variant="ghost" size="sm" onClick={onClear}>
            Clear filters
          </Button>
        )}
        <span className="ml-auto text-xs tabular-nums text-muted-foreground">
          {total} {total === 1 ? 'ticket' : 'tickets'}
        </span>
      </div>
      <FilterChips ariaLabel="Filter by status" options={buildStatusTabs(summary)} value={filters.tab} onChange={(tab) => onApply({ tab })} />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <FilterChips ariaLabel="Filter by priority" options={PRIORITY_FILTER_OPTIONS} value={filters.priority} onChange={(priority) => onApply({ priority })} />
        <FilterChips ariaLabel="Filter by owner" options={ASSIGNMENT_FILTER_OPTIONS} value={filters.assignment} onChange={(assignment) => onApply({ assignment })} />
      </div>
    </div>
  );
}
