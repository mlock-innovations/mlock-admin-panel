import type { ReactNode } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  align?: 'left' | 'right';
  className?: string;
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: readonly T[];
  rowKey: (row: T) => string;
  /** Names the table for screen readers, e.g. "Stations". */
  ariaLabel: string;
  onRowClick?: (row: T) => void;
  selectedKey?: string | null;
}

export default function DataTable<T>({ columns, rows, rowKey, ariaLabel, onRowClick, selectedKey }: DataTableProps<T>) {
  const clickable = onRowClick !== undefined;

  return (
    <Table aria-label={ariaLabel}>
      <TableHeader>
        <TableRow className="bg-muted/40 hover:bg-muted/40">
          {columns.map((column) => (
            <TableHead
              key={column.key}
              className={cn('h-10 px-4 text-xs font-medium text-muted-foreground', column.align === 'right' && 'text-right')}
            >
              {column.header}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => {
          const key = rowKey(row);
          return (
            <TableRow
              key={key}
              data-state={key === selectedKey ? 'selected' : undefined}
              tabIndex={clickable ? 0 : undefined}
              onClick={clickable ? () => onRowClick?.(row) : undefined}
              onKeyDown={
                clickable
                  ? (event) => {
                      if (event.target !== event.currentTarget) return;
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        onRowClick?.(row);
                      }
                    }
                  : undefined
              }
              className={cn(clickable && 'cursor-pointer focus-visible:bg-accent focus-visible:outline-none')}
            >
              {columns.map((column) => (
                <TableCell key={column.key} className={cn('px-4 py-3', column.align === 'right' && 'text-right', column.className)}>
                  {column.render(row)}
                </TableCell>
              ))}
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
