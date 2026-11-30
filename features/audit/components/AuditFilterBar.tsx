'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import FilterChips from '@/components/shared/FilterChips';
import SearchInput from '@/components/shared/SearchInput';
import { Button } from '@/components/ui/button';
import { AUDIT_GROUP_OPTIONS, AUDIT_RANGE_OPTIONS } from '../lib/audit-filters';
import type { AuditFilters } from '../lib/audit-query';

const SEARCH_DELAY_MS = 300;
const SEARCH_MAX_LENGTH = 100;

interface AuditSearchBoxProps {
  initial: string;
  onCommit: (search: string) => void;
}

// The search box waits until typing pauses, so every key press does not reload the list.
// To clear it from outside, the parent gives it a new key, which starts it empty again.
function AuditSearchBox({ initial, onCommit }: AuditSearchBoxProps) {
  const [text, setText] = useState(initial);
  const committed = useRef(initial);

  useEffect(() => {
    const timer = setTimeout(() => {
      const next = text.trim().slice(0, SEARCH_MAX_LENGTH);
      if (next === committed.current) return;
      committed.current = next;
      onCommit(next);
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text, onCommit]);

  return (
    <SearchInput
      value={text}
      onChange={setText}
      placeholder="Search actions, admins, record IDs, IP addresses"
      ariaLabel="Search the audit log"
      className="w-full sm:w-96"
    />
  );
}

interface AuditFilterBarProps {
  filters: AuditFilters;
  hasActive: boolean;
  total: number;
  /** Changes when the filters are cleared, so the search box empties itself. */
  searchKey: number;
  onApply: (updates: Partial<AuditFilters>) => void;
  onClear: () => void;
}

// Search on top, record chips and date chips below. Everything takes effect immediately.
export function AuditFilterBar({ filters, hasActive, total, searchKey, onApply, onClear }: AuditFilterBarProps) {
  const commitSearch = useCallback((search: string) => onApply({ search }), [onApply]);

  return (
    <div className="space-y-3 border-b border-border p-4">
      <div className="flex flex-wrap items-center gap-3">
        <AuditSearchBox key={searchKey} initial={filters.search} onCommit={commitSearch} />
        {hasActive ? (
          <Button type="button" variant="ghost" size="sm" onClick={onClear}>
            Clear filters
          </Button>
        ) : null}
        <span className="ml-auto text-xs tabular-nums text-muted-foreground">
          {total} {total === 1 ? 'action' : 'actions'}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <FilterChips ariaLabel="Filter by record" options={AUDIT_GROUP_OPTIONS} value={filters.group} onChange={(group) => onApply({ group })} />
        <FilterChips ariaLabel="Filter by date" options={AUDIT_RANGE_OPTIONS} value={filters.range} onChange={(range) => onApply({ range })} />
      </div>
    </div>
  );
}
