import { describe, expect, it } from 'vitest';
import { buildDashboardStats, dashboardRows, type DashboardStatKey } from '../../features/dashboard/lib/dashboard-summary';
import { lowBalanceMode } from '../../features/dashboard/lib/low-balance-view';
import type { DashboardStats } from '../../features/dashboard/types/dashboard.types';

// The backend sends null for any figure the signed-in admin may not see. The screen must show nothing for it:
// no cell, no zero, no dash.

const HIDDEN: DashboardStats = {
  total_stations: null,
  total_lockers: null,
  occupied_lockers: null,
  active_bookings: null,
  revenue_today_paise: null,
  revenue_this_month_paise: null,
  new_users_today: null,
  total_users: null,
};

const FULL: DashboardStats = {
  total_stations: 3,
  total_lockers: 30,
  occupied_lockers: 12,
  active_bookings: 9,
  revenue_today_paise: 125000,
  revenue_this_month_paise: 4500000,
  new_users_today: 4,
  total_users: 210,
};

const REVENUE_ONLY: DashboardStats = { ...HIDDEN, revenue_today_paise: 125000, revenue_this_month_paise: 4500000 };

function keys(stats: DashboardStats): DashboardStatKey[] {
  const groups = buildDashboardStats(stats);
  return [...groups.now, ...groups.network].map((cell) => cell.key);
}

function rowSizes(stats: DashboardStats): number[] {
  return dashboardRows(buildDashboardStats(stats)).map((row) => row.length);
}

describe('buildDashboardStats with hidden figures', () => {
  it('CRITICAL: shows no cell at all when every figure is hidden', () => {
    expect(keys(HIDDEN)).toEqual([]);
  });

  it('shows all eight cells when nothing is hidden', () => {
    expect(keys(FULL)).toEqual(['revenueToday', 'activeBookings', 'occupancy', 'newUsers', 'stations', 'lockers', 'users', 'revenueMonth']);
  });

  it('CRITICAL: a revenue-only role (Finance) sees only the two revenue cells', () => {
    expect(keys(REVENUE_ONLY)).toEqual(['revenueToday', 'revenueMonth']);
  });

  it('keeps the values of the visible cells correct', () => {
    const groups = buildDashboardStats(REVENUE_ONLY);
    expect(groups.now[0]).toMatchObject({ key: 'revenueToday', value: '₹1,250' });
    expect(groups.network[0]).toMatchObject({ key: 'revenueMonth', value: '₹45,000' });
  });

  it.each([
    ['stations', { ...HIDDEN, total_stations: 3 }, ['stations']],
    ['bookings', { ...HIDDEN, active_bookings: 9 }, ['activeBookings']],
    ['lockers', { ...HIDDEN, total_lockers: 30, occupied_lockers: 12 }, ['occupancy', 'lockers']],
    ['users', { ...HIDDEN, new_users_today: 4, total_users: 210 }, ['newUsers', 'users']],
  ] as Array<[string, DashboardStats, DashboardStatKey[]]>)('access to %s alone shows only its own cells', (_name, stats, expected) => {
    expect(keys(stats)).toEqual(expected);
  });

  it('CRITICAL: half-hidden locker figures show neither locker cell (fails closed)', () => {
    expect(keys({ ...HIDDEN, total_lockers: 30 })).toEqual([]);
    expect(keys({ ...HIDDEN, occupied_lockers: 12 })).toEqual([]);
  });

  it('a zero is still a real figure and is shown, only null is hidden', () => {
    expect(keys({ ...HIDDEN, active_bookings: 0 })).toEqual(['activeBookings']);
  });
});

describe('dashboardRows', () => {
  it('has no rows when nothing is visible', () => {
    expect(dashboardRows(buildDashboardStats(HIDDEN))).toEqual([]);
  });

  it('keeps the usual 4 + 4 layout when everything is visible', () => {
    expect(rowSizes(FULL)).toEqual([4, 4]);
  });

  it('puts two cells in one row', () => {
    expect(rowSizes(REVENUE_ONLY)).toEqual([2]);
  });

  it('fills rows of four in the usual order and puts the rest in a shorter last row', () => {
    const fiveCells: DashboardStats = { ...HIDDEN, revenue_today_paise: 100, revenue_this_month_paise: 200, active_bookings: 1, new_users_today: 1, total_users: 5 };
    expect(rowSizes(fiveCells)).toEqual([4, 1]);
    const rows = dashboardRows(buildDashboardStats(fiveCells));
    expect(rows.flat().map((cell) => cell.key)).toEqual(['revenueToday', 'activeBookings', 'newUsers', 'users', 'revenueMonth']);
  });
});

describe('lowBalanceMode', () => {
  it('is loading while the first load runs', () => {
    expect(lowBalanceMode({ loading: true, error: '', count: 0 })).toBe('loading');
  });

  it('keeps the list on screen while a refresh runs (no flicker)', () => {
    expect(lowBalanceMode({ loading: true, error: '', count: 2 })).toBe('list');
  });

  it('CRITICAL: shows an error, never the empty message, when the load failed and nothing is loaded', () => {
    expect(lowBalanceMode({ loading: false, error: 'Request failed: 403', count: 0 })).toBe('error');
  });

  it('keeps showing the last list when a refresh fails', () => {
    expect(lowBalanceMode({ loading: false, error: 'Request failed: 500', count: 2 })).toBe('list');
  });

  it('shows the empty message only when the load worked and nobody is low', () => {
    expect(lowBalanceMode({ loading: false, error: '', count: 0 })).toBe('empty');
  });

  it('shows the list when there are users', () => {
    expect(lowBalanceMode({ loading: false, error: '', count: 3 })).toBe('list');
  });
});
