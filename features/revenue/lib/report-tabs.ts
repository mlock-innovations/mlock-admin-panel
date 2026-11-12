import type { SegmentOption } from '@/components/shared/SegmentedControl';
import type { RevenueDimension } from '../types/report.types';

// The sections of the Revenue page that exist so far.
export type RevenueTab = 'overview' | 'when';

export const TAB_OPTIONS: readonly SegmentOption<RevenueTab>[] = [
  { value: 'overview', label: 'Overview' },
  { value: 'when', label: 'When' },
];

/** The slices the When section reads. */
export const WHEN_DIMENSIONS = ['hour', 'weekday', 'weekday_hour'] as const satisfies readonly RevenueDimension[];

/** Which slice the CSV button downloads on each section. */
export function exportDimension(tab: RevenueTab): RevenueDimension {
  return tab === 'when' ? 'hour' : 'time';
}
