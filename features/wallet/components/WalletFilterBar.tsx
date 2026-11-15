'use client';

import FilterChips from '@/components/shared/FilterChips';
import type { WalletTxChip, WalletTxFilter } from '../lib/wallet-transactions';

interface WalletFilterBarProps {
  chips: WalletTxChip[];
  filter: WalletTxFilter;
  /** For example "Showing 20 of 33". */
  countLabel: string;
  onFilterChange: (filter: WalletTxFilter) => void;
}

// Type chips for the transactions already loaded, and how many of the wallet's transactions are on screen.
export function WalletFilterBar({ chips, filter, countLabel, onFilterChange }: WalletFilterBarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
      <FilterChips ariaLabel="Filter transactions by type" options={chips} value={filter} onChange={onFilterChange} />
      <span className="text-xs text-muted-foreground">{countLabel}</span>
    </div>
  );
}
