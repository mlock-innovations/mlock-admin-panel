'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo, useState, type CSSProperties } from 'react';
import ErrorBanner from '@/components/shared/ErrorBanner';
import { TONE_TEXT } from '@/components/shared/tone';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { useUserBookingCalendar } from '../hooks/useUserBookingCalendar';
import { WEEKDAY_LABELS, buildMonthGrid, cellTooltip, istDateString, monthTotal, type CalendarCell, type ShadeLevel } from '../lib/booking-calendar';
import { canStepForward, istYearMonth, monthLabel, stepMonth } from '../lib/heatmap-range';
import { DayBookingsList } from './DayBookingsList';

// How much of the accent colour each shade uses. Level 0 (no bookings) has its own plain background.
const SHADE_PERCENT: Record<1 | 2 | 3 | 4, number> = { 1: 22, 2: 42, 3: 66, 4: 100 };

function shadeStyle(level: ShadeLevel): CSSProperties | undefined {
  if (level === 0) return undefined;
  return { background: `color-mix(in srgb, ${TONE_TEXT.info} ${SHADE_PERCENT[level]}%, transparent)` };
}

function shadeClass(level: ShadeLevel): string {
  if (level === 0) return 'bg-muted/50 text-muted-foreground';
  return level >= 3 ? 'text-white' : 'text-foreground';
}

interface DayCellProps {
  cell: CalendarCell;
  /** 0 for Monday to 6 for Sunday, used to keep the tooltip inside the card. */
  column: number;
  isToday: boolean;
  isSelected: boolean;
  isFuture: boolean;
  onSelect: (date: string) => void;
}

function DayCell({ cell, column, isToday, isSelected, isFuture, onSelect }: DayCellProps) {
  const tooltip = isToday ? `${cellTooltip(cell)} \u00b7 today` : cellTooltip(cell);
  const align = column <= 1 ? 'left-0' : column >= 5 ? 'right-0' : 'left-1/2 -translate-x-1/2';
  return (
    <button
      type="button"
      aria-label={tooltip}
      aria-pressed={isSelected}
      disabled={isFuture}
      onClick={() => onSelect(cell.date)}
      className={cn(
        'group relative flex h-11 w-full flex-col items-center justify-center rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
        shadeClass(cell.level),
        isFuture ? 'cursor-default' : 'cursor-pointer',
        isSelected ? 'ring-2 ring-foreground ring-offset-2 ring-offset-card' : isToday && 'ring-2 ring-foreground/50',
      )}
      style={shadeStyle(cell.level)}
    >
      <span className="text-[10px] leading-none opacity-80">{cell.day}</span>
      {cell.count > 0 ? <span className="text-sm leading-tight font-semibold">{cell.count}</span> : null}
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute bottom-full z-20 mb-1.5 hidden rounded-md border border-border bg-popover px-2 py-1 text-xs font-normal whitespace-nowrap text-popover-foreground shadow-md group-hover:block group-focus-visible:block',
          align,
        )}
      >
        {tooltip}
      </span>
    </button>
  );
}

// One month as a calendar: a square per day, darker for days with more bookings. Today has a ring.
// Clicking a day lists that day's bookings underneath.
export function BookingCalendar({ userId }: { userId: string }) {
  const [now] = useState(() => new Date());
  const [period, setPeriod] = useState(() => istYearMonth(new Date()));
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const { days, loading, error } = useUserBookingCalendar(userId, period.year, period.month);
  const weeks = useMemo(() => buildMonthGrid(period.year, period.month, days), [period, days]);

  const today = istDateString(now);
  const monthRange = { kind: 'month', year: period.year, month: period.month } as const;
  const title = monthLabel(period.year, period.month);
  const total = monthTotal(weeks);
  const selectedCell = selectedDate === null ? undefined : weeks.flat().find((cell) => cell?.date === selectedDate);

  function step(delta: 1 | -1) {
    const next = stepMonth(monthRange, delta, now);
    if (next.kind === 'month') {
      setPeriod({ year: next.year, month: next.month });
      setSelectedDate(null);
    }
  }

  function toggleDay(date: string) {
    setSelectedDate((current) => (current === date ? null : date));
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <Button type="button" size="sm" variant="ghost" aria-label="Previous month" onClick={() => step(-1)}>
            <ChevronLeft aria-hidden="true" />
          </Button>
          <span className="min-w-28 text-center text-sm font-medium text-foreground">{title}</span>
          <Button type="button" size="sm" variant="ghost" aria-label="Next month" disabled={!canStepForward(monthRange, now)} onClick={() => step(1)}>
            <ChevronRight aria-hidden="true" />
          </Button>
        </div>
        {loading || error ? null : (
          <p className="text-xs text-muted-foreground">{total === 0 ? `No bookings in ${title}` : `${total} ${total === 1 ? 'booking' : 'bookings'} in ${title}`}</p>
        )}
      </div>

      {error ? (
        <ErrorBanner message={error} />
      ) : loading ? (
        <Skeleton className="h-56 w-full" />
      ) : (
        <div>
          <div className="grid grid-cols-7 gap-1.5 text-center text-xs text-muted-foreground">
            {WEEKDAY_LABELS.map((label) => (
              <span key={label}>{label}</span>
            ))}
          </div>
          <div className="mt-1.5 grid grid-cols-7 gap-1.5">
            {weeks.flatMap((week, weekIndex) =>
              week.map((cell, index) =>
                cell ? (
                  <DayCell
                    key={cell.date}
                    cell={cell}
                    column={index}
                    isToday={cell.date === today}
                    isSelected={cell.date === selectedDate}
                    isFuture={cell.date > today}
                    onSelect={toggleDay}
                  />
                ) : (
                  <div key={`blank-${weekIndex}-${index}`} aria-hidden="true" />
                ),
              ),
            )}
          </div>
          <div className="mt-3 flex items-center justify-end gap-1.5 text-xs text-muted-foreground" aria-hidden="true">
            <span>Less</span>
            {([0, 1, 2, 3, 4] as const).map((level) => (
              <span key={level} className={cn('size-3.5 rounded-sm', level === 0 && 'bg-muted/50')} style={shadeStyle(level)} />
            ))}
            <span>More</span>
          </div>
        </div>
      )}

      {selectedDate !== null && selectedCell ? <DayBookingsList userId={userId} date={selectedDate} calendarCount={selectedCell.count} /> : null}
    </div>
  );
}
