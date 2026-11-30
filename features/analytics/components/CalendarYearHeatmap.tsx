'use client';

import { useMemo } from 'react';
import HeatMap from '@uiw/react-heat-map';
import { COLORS } from '@/utils/constants';
import { HEAT_COLORS } from '../lib/heat-colors';
import type { DailyBookingCount } from '../types/analytics.types';

interface CalendarYearHeatmapProps {
  year: number;
  days: readonly DailyBookingCount[];
}

// A whole year, one square per day. The library picks the colour of the highest threshold at or below a day's count,
// so the thresholds are scaled to the busiest day and a quiet year still shows a readable gradient.
export function CalendarYearHeatmap({ year, days }: CalendarYearHeatmapProps) {
  const value = useMemo(
    () => days.map((d) => ({ date: d.date.slice(0, 10).replace(/-/g, '/'), count: d.booking_count })),
    [days],
  );
  const maxCount = useMemo(() => days.reduce((m, d) => Math.max(m, d.booking_count), 0), [days]);

  const panelColors = useMemo<Record<number, string>>(() => {
    const colors: Record<number, string> = { 0: HEAT_COLORS[0] };
    if (maxCount <= 0) return colors;
    colors[1] = HEAT_COLORS[1];
    colors[Math.max(1, Math.ceil(maxCount * 0.25))] = HEAT_COLORS[2];
    colors[Math.max(1, Math.ceil(maxCount * 0.5))] = HEAT_COLORS[3];
    colors[Math.max(1, Math.ceil(maxCount * 0.75))] = HEAT_COLORS[4];
    return colors;
  }, [maxCount]);

  return (
    <div style={{ overflowX: 'auto', paddingBottom: '24px' }}>
      <div style={{ minWidth: '1100px' }}>
        <HeatMap
          value={value}
          startDate={new Date(`${year}-01-01`)}
          endDate={new Date(`${year}-12-31`)}
          width={1100}
          rectSize={16}
          space={4}
          panelColors={panelColors}
          style={{ color: COLORS.textFaint }}
          rectProps={{ rx: 3 }}
          rectRender={(props, data) => {
            const [y, m, d] = data.date.split('/');
            const label = new Date(Number(y), Number(m) - 1, Number(d)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
            const { key, ...rest } = props;
            return (
              <rect key={key} {...rest}>
                <title>{`${label}: ${data.count} booking${data.count !== 1 ? 's' : ''}`}</title>
              </rect>
            );
          }}
        />
      </div>
    </div>
  );
}
