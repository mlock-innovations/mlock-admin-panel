'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { pageWindow } from '@/lib/paginate';
import { cn } from '@/lib/utils';

interface PaginationProps {
  page: number;
  pageCount: number;
  from: number;
  to: number;
  total: number;
  onPageChange: (page: number) => void;
  /** Plural noun for the summary, e.g. "stations". */
  itemLabel: string;
}

const BASE =
  'grid h-8 min-w-8 place-items-center rounded-md border px-2 text-xs tabular-nums transition-colors ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40';
const IDLE = 'border-transparent text-muted-foreground hover:bg-accent hover:text-foreground';
const CURRENT = 'border-border bg-background font-semibold text-foreground shadow-xs';
const STEP = 'border-border text-muted-foreground hover:bg-accent hover:text-foreground';

export default function Pagination({ page, pageCount, from, to, total, onPageChange, itemLabel }: PaginationProps) {
  if (total === 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 text-xs text-muted-foreground">
      <span className="tabular-nums">
        Showing {from}–{to} of {total} {itemLabel}
      </span>
      {pageCount > 1 ? (
        <nav aria-label="Pagination" className="flex items-center gap-1">
          <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => onPageChange(page - 1)} className={cn(BASE, STEP)}>
            <ChevronLeft aria-hidden="true" className="size-4" />
          </button>
          {pageWindow(page, pageCount).map((item, index) =>
            item === 'gap' ? (
              <span key={`gap-${index}`} aria-hidden="true" className="px-1">…</span>
            ) : (
              <button
                key={item}
                type="button"
                aria-label={`Page ${item}`}
                aria-current={item === page ? 'page' : undefined}
                onClick={() => onPageChange(item)}
                className={cn(BASE, item === page ? CURRENT : IDLE)}
              >
                {item}
              </button>
            ),
          )}
          <button type="button" aria-label="Next page" disabled={page >= pageCount} onClick={() => onPageChange(page + 1)} className={cn(BASE, STEP)}>
            <ChevronRight aria-hidden="true" className="size-4" />
          </button>
        </nav>
      ) : null}
    </div>
  );
}
