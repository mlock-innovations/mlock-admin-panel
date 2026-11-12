export interface PageSlice<T> {
  items: T[];
  page: number;
  pageCount: number;
  total: number;
  /** 1-based position of the first row on this page, 0 when the list is empty. */
  from: number;
  /** 1-based position of the last row on this page. */
  to: number;
}

// Returns one page of a list. A page number that is too high, too low or not a number is corrected.
export function paginate<T>(items: readonly T[], page: number, pageSize: number): PageSlice<T> {
  const size = Number.isFinite(pageSize) && pageSize >= 1 ? Math.floor(pageSize) : 1;
  const total = items.length;
  const pageCount = Math.max(1, Math.ceil(total / size));
  const requested = Number.isFinite(page) ? Math.floor(page) : 1;
  const current = Math.min(pageCount, Math.max(1, requested));
  const start = (current - 1) * size;
  const end = Math.min(total, start + size);
  return {
    items: items.slice(start, end),
    page: current,
    pageCount,
    total,
    from: total === 0 ? 0 : start + 1,
    to: end,
  };
}

export type PageItem = number | 'gap';

// The page numbers to show in a pager: always the first and last page and the pages around the current one,
// with a gap marker where pages are skipped.
export function pageWindow(page: number, pageCount: number): PageItem[] {
  if (pageCount <= 7) return Array.from({ length: Math.max(1, pageCount) }, (_, i) => i + 1);
  const items: PageItem[] = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(pageCount - 1, page + 1);
  if (start > 2) items.push('gap');
  for (let p = start; p <= end; p += 1) items.push(p);
  if (end < pageCount - 1) items.push('gap');
  items.push(pageCount);
  return items;
}
