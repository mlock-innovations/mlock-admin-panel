'use client';

import { ChevronRight } from 'lucide-react';

interface RowViewButtonProps {
  onView: () => void;
  /** Names the button for screen readers, e.g. "View Oversight Station A". */
  ariaLabel: string;
}

export default function RowViewButton({ onView, ariaLabel }: RowViewButtonProps) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onClick={(event) => {
        event.stopPropagation();
        onView();
      }}
      className="inline-flex h-8 items-center gap-1 rounded-lg bg-primary/10 px-3 text-xs font-medium text-primary transition-colors hover:bg-primary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      View
      <ChevronRight aria-hidden="true" className="size-3.5" />
    </button>
  );
}
