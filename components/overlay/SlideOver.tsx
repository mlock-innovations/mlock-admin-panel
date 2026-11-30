'use client';

import type { ReactNode } from 'react';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

interface SlideOverProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  subtitle?: string;
  /** Shown under the title, e.g. a status pill. */
  headerExtra?: ReactNode;
  /** Sits to the left of the title, e.g. an icon tile. */
  leading?: ReactNode;
  children: ReactNode;
  /** Fixed bar at the bottom, for the primary action. */
  footer?: ReactNode;
  /** 'wide' is for two-column details such as a station. Default is the 520px panel. */
  size?: 'default' | 'wide';
  /** No padding and no body scroll, so the content can lay out and scroll its own columns. */
  bare?: boolean;
}

// The detail panel that slides in from the right (booking, user, payment, station...).
// It is a modal: the page behind is dimmed, focus stays inside, Esc or an outside click closes it.
export default function SlideOver({ open, onOpenChange, title, subtitle, headerExtra, leading, children, footer, size = 'default', bare = false }: SlideOverProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className={cn('gap-0 p-0 data-[side=right]:w-full', size === 'wide' ? 'data-[side=right]:sm:max-w-[1040px]' : 'data-[side=right]:sm:max-w-[520px]')}
      >
        <SheetHeader className="gap-1 border-b border-border p-5 pr-12">
          <div className="flex items-center gap-3">
            {leading}
            <div className="min-w-0">
              <SheetTitle className="text-lg">{title}</SheetTitle>
              <SheetDescription className={cn(!subtitle && 'sr-only')}>{subtitle ?? `Details for ${title}`}</SheetDescription>
            </div>
          </div>
          {headerExtra ? <div className="mt-2">{headerExtra}</div> : null}
        </SheetHeader>
        <div className={cn('flex-1', bare ? 'flex min-h-0 flex-col overflow-hidden' : 'overflow-y-auto p-5')}>{children}</div>
        {footer ? <SheetFooter className="flex-row justify-end border-t border-border p-4">{footer}</SheetFooter> : null}
      </SheetContent>
    </Sheet>
  );
}
