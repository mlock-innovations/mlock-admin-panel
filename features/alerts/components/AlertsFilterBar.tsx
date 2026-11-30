'use client';

import FilterChips from '@/components/shared/FilterChips';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { AlertListFilters } from '../hooks/useAlertList';
import { ALERT_CATEGORY_FILTER_OPTIONS, ALERT_SEVERITY_FILTER_OPTIONS, ALERT_STATUS_FILTER_OPTIONS, type AlertFilterOption } from '../lib/alert-actions';

// The dropdown cannot hold an empty value, so "All" travels as this word and is turned back into '' for the filters.
const ANY = 'any';

interface AlertsFilterBarProps {
  /** The filters that are currently applied to the list. */
  filters: AlertListFilters;
  hasActive: boolean;
  /** Applies the given filters straight away and returns to page 1. */
  onApply: (updates: Partial<AlertListFilters>) => void;
  onClear: () => void;
}

interface FilterSelectProps {
  label: string;
  anyLabel: string;
  options: AlertFilterOption[];
  value: string;
  onChange: (value: string) => void;
}

function FilterSelect({ label, anyLabel, options, value, onChange }: FilterSelectProps) {
  return (
    <label className="flex items-center gap-2 text-xs text-muted-foreground">
      {label}
      <Select value={value === '' ? ANY : value} onValueChange={(next) => onChange(next === ANY ? '' : next)}>
        <SelectTrigger aria-label={label} className="w-40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value || ANY} value={option.value === '' ? ANY : option.value}>
              {option.value === '' ? anyLabel : option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </label>
  );
}

// One compact row: status chips, then Severity and Type dropdowns. Everything takes effect immediately.
export function AlertsFilterBar({ filters, hasActive, onApply, onClear }: AlertsFilterBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-border p-4">
      <FilterChips ariaLabel="Filter alerts by status" options={ALERT_STATUS_FILTER_OPTIONS} value={filters.status} onChange={(status) => onApply({ status })} />
      <div className="flex flex-wrap items-center gap-3">
        <FilterSelect label="Severity" anyLabel="Any severity" options={ALERT_SEVERITY_FILTER_OPTIONS} value={filters.severity} onChange={(severity) => onApply({ severity })} />
        <FilterSelect label="Type" anyLabel="Any type" options={ALERT_CATEGORY_FILTER_OPTIONS} value={filters.category} onChange={(category) => onApply({ category })} />
        {hasActive ? (
          <Button type="button" variant="ghost" size="sm" onClick={onClear}>
            Clear filters
          </Button>
        ) : null}
      </div>
    </div>
  );
}
