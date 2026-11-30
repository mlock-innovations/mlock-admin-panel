import { describe, expect, it } from 'vitest';
import { createDashboardState, dashboardReducer } from '../../features/dashboard/lib/dashboard-state';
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
const NEWER: DashboardStats = { ...STATS, active_bookings: 10 };
const T1 = new Date('2026-10-18T13:00:00.000Z');
const T2 = new Date('2026-10-18T13:00:30.000Z');

describe('createDashboardState', () => {
  it('starts loading with nothing to show', () => {
    expect(createDashboardState()).toEqual({
      stats: null,
      loading: true,
      refreshing: false,
      error: '',
      updatedAt: null,
    });
  });
});

describe('dashboardReducer', () => {
  it('keeps showing the spinner while the first load is running', () => {
    const state = dashboardReducer(createDashboardState(), { type: 'loadStarted' });
    expect(state.loading).toBe(true);
    expect(state.refreshing).toBe(false);
    expect(state.stats).toBeNull();
  });

  it('shows the numbers and the update time once loaded', () => {
    const state = dashboardReducer(createDashboardState(), { type: 'loaded', stats: STATS, at: T1 });
    expect(state.stats).toEqual(STATS);
    expect(state.updatedAt).toEqual(T1);
    expect(state.loading).toBe(false);
    expect(state.refreshing).toBe(false);
    expect(state.error).toBe('');
  });

  it('keeps the old numbers on screen while a later refresh runs', () => {
    const loaded = dashboardReducer(createDashboardState(), { type: 'loaded', stats: STATS, at: T1 });
    const state = dashboardReducer(loaded, { type: 'loadStarted' });
    expect(state.stats).toEqual(STATS);
    expect(state.loading).toBe(false);
    expect(state.refreshing).toBe(true);
  });

  it('replaces the numbers and the update time when a refresh succeeds', () => {
    const loaded = dashboardReducer(createDashboardState(), { type: 'loaded', stats: STATS, at: T1 });
    const refreshing = dashboardReducer(loaded, { type: 'loadStarted' });
    const state = dashboardReducer(refreshing, { type: 'loaded', stats: NEWER, at: T2 });
    expect(state.stats).toEqual(NEWER);
    expect(state.updatedAt).toEqual(T2);
    expect(state.refreshing).toBe(false);
  });

  it('shows the error and no numbers when the first load fails', () => {
    const started = dashboardReducer(createDashboardState(), { type: 'loadStarted' });
    const state = dashboardReducer(started, { type: 'failed', message: 'Request failed: 500' });
    expect(state.error).toBe('Request failed: 500');
    expect(state.stats).toBeNull();
    expect(state.loading).toBe(false);
  });

  it('keeps the old numbers and their time when a refresh fails', () => {
    const loaded = dashboardReducer(createDashboardState(), { type: 'loaded', stats: STATS, at: T1 });
    const refreshing = dashboardReducer(loaded, { type: 'loadStarted' });
    const state = dashboardReducer(refreshing, { type: 'failed', message: 'Request failed: 502' });
    expect(state.stats).toEqual(STATS);
    expect(state.updatedAt).toEqual(T1);
    expect(state.error).toBe('Request failed: 502');
    expect(state.refreshing).toBe(false);
    expect(state.loading).toBe(false);
  });

  it('clears the error when a later load succeeds', () => {
    const failed = dashboardReducer(createDashboardState(), { type: 'failed', message: 'Request failed: 500' });
    const state = dashboardReducer(failed, { type: 'loaded', stats: STATS, at: T1 });
    expect(state.error).toBe('');
  });
});
