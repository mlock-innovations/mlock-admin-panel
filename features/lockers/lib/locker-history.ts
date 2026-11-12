// ─── Locker booking history: paging rules ─────────────────────────────────────
// Pure helpers for the Bookings tab of the locker detail. Pages are counted from 0.

/** How many pages the list needs. Always at least 1, so an empty list still shows "page 1". */
export function pageCount(total: number, pageSize: number): number {
  if (pageSize <= 0 || total <= 0) return 1;
  return Math.ceil(total / pageSize);
}

/** "1\u201310 of 23", or "No bookings" when the list is empty. */
export function rangeLabel(page: number, pageSize: number, total: number): string {
  if (total <= 0) return 'No bookings';
  const end = Math.min(total, (page + 1) * pageSize);
  const start = Math.min(page * pageSize + 1, end);
  return `${start}\u2013${end} of ${total}`;
}
