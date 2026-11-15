'use client';

import { useMemo } from 'react';
import { COLORS } from '@/utils/constants';
import type { BookingTimeBucket } from '@/types/common.types';

interface BookingTimeHeatmapProps {
  distribution: BookingTimeBucket[];
  emptyMessage?: string;
}

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const ACCENT_RGB = '0, 113, 227'; // matches COLORS.accent (#0071e3)

export function BookingTimeHeatmap({ distribution, emptyMessage = 'No booking data for this period.' }: BookingTimeHeatmapProps) {
  const { grid, max } = useMemo(() => {
    const g = new Map<string, number>();
    let m = 0;
    for (const bucket of distribution) {
      g.set(`${bucket.day_of_week}-${bucket.hour_of_day}`, bucket.booking_count);
      if (bucket.booking_count > m) m = bucket.booking_count;
    }
    return { grid: g, max: m };
  }, [distribution]);

  if (distribution.length === 0) {
    return <div style={{ fontSize: '12px', color: COLORS.textFaint }}>{emptyMessage}</div>;
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '32px repeat(24, 1fr)', gap: '2px', minWidth: '580px' }}>
        <div />
        {Array.from({ length: 24 }, (_, h) => (
          <div key={h} style={{ fontSize: '9px', color: COLORS.textFaint, textAlign: 'center' }}>
            {h % 6 === 0 ? h : ''}
          </div>
        ))}
        {DAY_LABELS.map((label, day) => (
          <div key={label} style={{ display: 'contents' }}>
            <div style={{ fontSize: '10px', color: COLORS.textFaint, display: 'flex', alignItems: 'center' }}>{label}</div>
            {Array.from({ length: 24 }, (_, hour) => {
              const count = grid.get(`${day}-${hour}`) ?? 0;
              const opacity = count === 0 ? 0 : 0.15 + 0.85 * (count / max);
              return (
                <div
                  key={hour}
                  title={count > 0 ? `${label} ${hour}:00 — ${count} booking${count !== 1 ? 's' : ''}` : undefined}
                  style={{
                    aspectRatio: '1', borderRadius: '2px',
                    background: count === 0 ? '#1a1a1a' : `rgba(${ACCENT_RGB}, ${opacity})`,
                  }}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
