import { describe, expect, it } from 'vitest';
import { buildDashboardStats, type DashboardStat } from '../../features/dashboard/lib/dashboard-summary';
import type { DashboardStats } from '../../features/dashboard/types/dashboard.types';

const STATS: DashboardStats = {
  total_stations: 3,
  total_lockers: 30,
  occupied_lockers: 12,
  active_bookings: 9,
  revenue_today_paise: 125000,
  revenue_this_month_paise: 4500000,
  new_users_today: 4,
  total_users: 210,
};

const EMPTY: DashboardStats = {
  total_stations: 0,
  total_lockers: 0,
  occupied_lockers: 0,
  active_bookings: 0,
  revenue_today_paise: 0,
  revenue_this_month_paise: 0,
  new_users_today: 0,
  total_users: 0,
};

function stat(stats: DashboardStats, key: DashboardStat['key']): DashboardStat {
  const groups = buildDashboardStats(stats);
  const found = [...groups.now, ...groups.network].find((item) => item.key === key);
  if (!found) throw new Error(`no stat with key ${key}`);
  return found;
}

describe('buildDashboardStats layout', () => {
  it('has four cells right now and four for the network, in a fixed order', () => {
    const groups = buildDashboardStats(STATS);
    expect(groups.now.map((s) => s.key)).toEqual(['revenueToday', 'activeBookings', 'occupancy', 'newUsers']);
    expect(groups.network.map((s) => s.key)).toEqual(['stations', 'lockers', 'users', 'revenueMonth']);
  });
});

describe('buildDashboardStats with real numbers', () => {
  it('shows revenue in rupees and says what it counts', () => {
    expect(stat(STATS, 'revenueToday')).toMatchObject({
      label: 'Revenue today',
      value: '₹1,250',
      caption: 'Completed and active bookings',
      tone: 'success',
    });
    expect(stat(STATS, 'revenueMonth')).toMatchObject({
      label: 'Revenue this month',
      value: '₹45,000',
      caption: 'Completed and active bookings',
      tone: 'success',
    });
  });

  it('shows active bookings', () => {
    expect(stat(STATS, 'activeBookings')).toMatchObject({
      label: 'Active bookings',
      value: '9',
      caption: 'In progress right now',
      tone: 'info',
    });
  });

  it('shows occupancy as a percentage with the counts behind it', () => {
    expect(stat(STATS, 'occupancy')).toMatchObject({
      label: 'Locker occupancy',
      value: '40%',
      caption: '12 of 30 lockers in use',
      tone: 'info',
    });
  });

  it('shows new users and the network totals', () => {
    expect(stat(STATS, 'newUsers')).toMatchObject({ label: 'New users today', value: '4', caption: 'Since midnight', tone: 'success' });
    expect(stat(STATS, 'stations')).toMatchObject({ label: 'Stations', value: '3', caption: 'In your network', tone: 'info' });
    expect(stat(STATS, 'lockers')).toMatchObject({ label: 'Lockers', value: '30', caption: '12 in use', tone: 'info' });
    expect(stat(STATS, 'users')).toMatchObject({ label: 'Registered users', value: '210', caption: 'Active accounts', tone: 'info' });
  });

  it('groups large numbers the Indian way', () => {
    expect(stat({ ...STATS, revenue_today_paise: 123456700 }, 'revenueToday').value).toBe('₹12,34,567');
    expect(stat({ ...STATS, total_users: 1234567 }, 'users').value).toBe('12,34,567');
  });
});

describe('buildDashboardStats occupancy tone', () => {
  it('is neutral when nothing is in use', () => {
    expect(stat({ ...STATS, occupied_lockers: 0 }, 'occupancy')).toMatchObject({
      value: '0%',
      caption: '0 of 30 lockers in use',
      tone: 'neutral',
    });
  });

  it('turns to a warning from 90 percent, and not before', () => {
    expect(stat({ ...STATS, occupied_lockers: 26 }, 'occupancy').tone).toBe('info');
    expect(stat({ ...STATS, occupied_lockers: 27 }, 'occupancy').tone).toBe('warning');
    expect(stat({ ...STATS, occupied_lockers: 29 }, 'occupancy')).toMatchObject({ value: '97%', tone: 'warning' });
  });
});

describe('buildDashboardStats with nothing yet', () => {
  it('shows plain empty states instead of zeros that look like data', () => {
    expect(stat(EMPTY, 'revenueToday')).toMatchObject({ value: '₹0', caption: 'No revenue yet today', tone: 'neutral' });
    expect(stat(EMPTY, 'revenueMonth')).toMatchObject({ value: '₹0', caption: 'No revenue yet this month', tone: 'neutral' });
    expect(stat(EMPTY, 'activeBookings')).toMatchObject({ value: '0', caption: 'None in progress', tone: 'neutral' });
    expect(stat(EMPTY, 'newUsers')).toMatchObject({ value: '0', caption: 'No sign-ups yet today', tone: 'neutral' });
    expect(stat(EMPTY, 'stations')).toMatchObject({ value: '0', caption: 'No stations yet', tone: 'neutral' });
    expect(stat(EMPTY, 'lockers')).toMatchObject({ value: '0', caption: 'No lockers yet', tone: 'neutral' });
    expect(stat(EMPTY, 'users')).toMatchObject({ value: '0', caption: 'No accounts yet', tone: 'neutral' });
  });

  it('shows a dash, never 0 percent, when there are no lockers at all', () => {
    expect(stat(EMPTY, 'occupancy')).toMatchObject({ value: '—', caption: 'No lockers yet', tone: 'neutral' });
    expect(stat({ ...EMPTY, occupied_lockers: 3 }, 'occupancy').value).toBe('—');
  });
});
