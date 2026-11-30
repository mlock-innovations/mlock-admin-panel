'use client';

import FilterChips, { type ChipOption } from '@/components/shared/FilterChips';
import SearchInput from '@/components/shared/SearchInput';
import type { StatusFilter } from '../lib/stations-filter';

interface StationFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  status: StatusFilter;
  onStatusChange: (value: StatusFilter) => void;
  counts: Record<StatusFilter, number>;
}

export function StationFilters({ search, onSearchChange, status, onStatusChange, counts }: StationFiltersProps) {
  const options: ChipOption<StatusFilter>[] = [
    { value: 'all', label: 'All', count: counts.all },
    { value: 'active', label: 'Active', count: counts.active, tone: 'success' },
    { value: 'inactive', label: 'Inactive', count: counts.inactive, tone: 'neutral' },
    { value: 'maintenance', label: 'Maintenance', count: counts.maintenance, tone: 'warning' },
  ];
  if (counts.decommissioned > 0) {
    options.push({ value: 'decommissioned', label: 'Decommissioned', count: counts.decommissioned, tone: 'danger' });
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <FilterChips options={options} value={status} onChange={onStatusChange} ariaLabel="Filter stations by status" />
      <SearchInput
        value={search}
        onChange={onSearchChange}
        placeholder="Search name, area, city, pincode"
        ariaLabel="Search stations"
        className="w-full sm:w-72"
      />
    </div>
  );
}
