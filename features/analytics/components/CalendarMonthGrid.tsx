'use client';

import { useMemo } from 'react';
import { COLORS } from '@/utils/constants';
import { heatLevel, monthCells } from '../lib/analytics-view';
import { HEAT_COLORS } from '../lib/heat-colors';
import type { DailyBookingCount } from '../types/analytics.types';

interface CalendarMonthGridProps {
  year: number;
  month: number; // 1-12
  days: readonly DailyBookingCount[];
}

const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// A month as a calendar, Monday first. Each day is shaded by how busy it was compared with the busiest day shown.
export function CalendarMonthGrid({ year, month, days }: CalendarMonthGridProps) {
  const cells = useMemo(() => monthCells(year, month, days), [year, month, days]);
  const maxCount = useMemo(() => days.reduce((max, day) => Math.max(max, day.booking_count), 0), [days]);

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-2 grid grid-cols-7 gap-2 text-center text-xs text-muted-foreground">
        {WEEKDAY_LABELS.map((label) => (
          <div key={label}>{label}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-2">
        {cells.map((cell, index) => {
          if (!cell) return <div key={`blank-${index}`} />;
          const level = heatLevel(cell.count, maxCount);
          const text = `${cell.day} ${cell.count === 1 ? '1 booking' : `${cell.count} bookings`}`;
          return (
            <div
              key={cell.date}
              role="img"
              aria-label={text}
              title={text}
              className="flex aspect-square flex-col items-center justify-center rounded-lg text-xs"
              style={{ background: HEAT_COLORS[level], color: level === 4 ? COLORS.onAccent : level === 0 ? COLORS.textFaint : COLORS.text, border: `1px solid ${COLORS.borderFaint}` }}
            >
              <span className="opacity-70">{cell.day}</span>
              {cell.count > 0 ? <span className="text-sm font-semibold tabular-nums">{cell.count}</span> : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
