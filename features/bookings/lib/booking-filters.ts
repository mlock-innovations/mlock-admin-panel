// Pure helpers for the Bookings filter row. No React, no network, so they can be tested on their own.

export interface StatusChip {
  value: string;
  label: string;
}

export interface DateRange {
  fromDate: string;
  toDate: string;
}

export type DateField = 'fromDate' | 'toDate';

/** "active" becomes "Active". An empty string stays empty. */
export function statusLabel(status: string): string {
  if (status === '') return status;
  return status.charAt(0).toUpperCase() + status.slice(1);
}

/** The chips for the status filter: an "All" chip (empty value) followed by one chip per status. */
export function buildStatusChips(statuses: readonly string[]): StatusChip[] {
  return [{ value: '', label: 'All' }, ...statuses.map((status) => ({ value: status, label: statusLabel(status) }))];
}

/**
 * Applies one date change to the range and keeps the range possible.
 * Dates are yyyy-mm-dd text, which sorts correctly as plain text.
 * If the change would put From after To, the other date moves to match the one just changed.
 */
export function changeDateRange(current: DateRange, field: DateField, value: string): DateRange {
  const next: DateRange = { ...current, [field]: value };
  if (next.fromDate !== '' && next.toDate !== '' && next.fromDate > next.toDate) {
    if (field === 'fromDate') next.toDate = next.fromDate;
    else next.fromDate = next.toDate;
  }
  return next;
}
