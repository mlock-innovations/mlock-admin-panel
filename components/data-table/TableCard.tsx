import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface TableCardProps {
  children: ReactNode;
  className?: string;
}

// The rounded, bordered container that holds a toolbar, a table and its pager.
export default function TableCard({ children, className }: TableCardProps) {
  return (
    <div className={cn('overflow-hidden rounded-2xl border border-border bg-card shadow-xs', className)}>
      {children}
    </div>
  );
}
