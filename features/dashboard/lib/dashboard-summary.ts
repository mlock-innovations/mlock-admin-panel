// ─── Dashboard summary cells ──────────────────────────────────────────────────
// Pure logic for the cards at the top of the Dashboard: turns the network totals
// from the backend into the text, value and colour of each of the eight cells.
// The screen component adds the icons. No React, no network, so it can be tested directly.

import type { Tone } from '../../../components/shared/tone';
import { percentOf } from '../../../lib/percent';
import { formatNumber, formatRupeesShort } from '../../../utils/formatters';
import type { DashboardStats } from '../types/dashboard.types';

export type DashboardStatKey =
  | 'revenueToday'
  | 'activeBookings'
  | 'occupancy'
  | 'newUsers'
  | 'stations'
  | 'lockers'
  | 'users'
  | 'revenueMonth';

export interface DashboardStat {
  key: DashboardStatKey;
  label: string;
  value: string;
  caption: string;
  tone: Tone;
}

export interface DashboardStatGroups {
  /** What is happening right now. */
  now: DashboardStat[];
  /** The size of the network. */
  network: DashboardStat[];
}

// The backend adds up completed and active bookings. This is not the same as money
// collected on the Payments page, so the caption says exactly what is counted.
const REVENUE_CAPTION = 'Completed and active bookings';

// From this share of lockers in use the network is nearly full.
const NEARLY_FULL_PERCENT = 90;

function revenueStat(
  key: 'revenueToday' | 'revenueMonth',
  label: string,
  paise: number,
  emptyCaption: string,
): DashboardStat {
  const earned = paise > 0;
  return {
    key,
    label,
    value: formatRupeesShort(paise),
    caption: earned ? REVENUE_CAPTION : emptyCaption,
    tone: earned ? 'success' : 'neutral',
  };
}

function occupancyStat(occupied: number, total: number): DashboardStat {
  const label = 'Locker occupancy';
  if (total <= 0) {
    return { key: 'occupancy', label, value: '—', caption: 'No lockers yet', tone: 'neutral' };
  }
  const percent = percentOf(occupied, total);
  const tone: Tone = occupied <= 0 ? 'neutral' : percent >= NEARLY_FULL_PERCENT ? 'warning' : 'info';
  return {
    key: 'occupancy',
    label,
    value: `${percent}%`,
    caption: `${formatNumber(occupied)} of ${formatNumber(total)} lockers in use`,
    tone,
  };
}

function isCell(cell: DashboardStat | null): cell is DashboardStat {
  return cell !== null;
}

// A figure that arrives as null is one this admin may not see: it gets no cell at all, not a zero or a dash.
// The two locker cells need BOTH locker numbers; if only one arrives they are hidden too (fails closed).
export function buildDashboardStats(stats: DashboardStats): DashboardStatGroups {
  const {
    total_stations,
    total_lockers,
    occupied_lockers,
    active_bookings,
    revenue_today_paise,
    revenue_this_month_paise,
    new_users_today,
    total_users,
  } = stats;

  const lockersVisible = total_lockers !== null && occupied_lockers !== null;

  const now: Array<DashboardStat | null> = [
    revenue_today_paise === null ? null : revenueStat('revenueToday', 'Revenue today', revenue_today_paise, 'No revenue yet today'),
    active_bookings === null
      ? null
      : {
          key: 'activeBookings',
          label: 'Active bookings',
          value: formatNumber(active_bookings),
          caption: active_bookings > 0 ? 'In progress right now' : 'None in progress',
          tone: active_bookings > 0 ? 'info' : 'neutral',
        },
    lockersVisible ? occupancyStat(occupied_lockers, total_lockers) : null,
    new_users_today === null
      ? null
      : {
          key: 'newUsers',
          label: 'New users today',
          value: formatNumber(new_users_today),
          caption: new_users_today > 0 ? 'Since midnight' : 'No sign-ups yet today',
          tone: new_users_today > 0 ? 'success' : 'neutral',
        },
  ];

  const network: Array<DashboardStat | null> = [
    total_stations === null
      ? null
      : {
          key: 'stations',
          label: 'Stations',
          value: formatNumber(total_stations),
          caption: total_stations > 0 ? 'In your network' : 'No stations yet',
          tone: total_stations > 0 ? 'info' : 'neutral',
        },
    lockersVisible
      ? {
          key: 'lockers',
          label: 'Lockers',
          value: formatNumber(total_lockers),
          caption: total_lockers > 0 ? `${formatNumber(occupied_lockers)} in use` : 'No lockers yet',
          tone: total_lockers > 0 ? 'info' : 'neutral',
        }
      : null,
    total_users === null
      ? null
      : {
          key: 'users',
          label: 'Registered users',
          value: formatNumber(total_users),
          caption: total_users > 0 ? 'Active accounts' : 'No accounts yet',
          tone: total_users > 0 ? 'info' : 'neutral',
        },
    revenue_this_month_paise === null
      ? null
      : revenueStat('revenueMonth', 'Revenue this month', revenue_this_month_paise, 'No revenue yet this month'),
  ];

  return { now: now.filter(isCell), network: network.filter(isCell) };
}

// Each row holds up to four cells, in the usual order. With every figure visible this is the familiar 4 + 4;
// with fewer figures the cells close up instead of leaving gaps.
const CELLS_PER_ROW = 4;

export function dashboardRows(groups: DashboardStatGroups): DashboardStat[][] {
  const cells = [...groups.now, ...groups.network];
  const rows: DashboardStat[][] = [];
  for (let start = 0; start < cells.length; start += CELLS_PER_ROW) {
    rows.push(cells.slice(start, start + CELLS_PER_ROW));
  }
  return rows;
}
