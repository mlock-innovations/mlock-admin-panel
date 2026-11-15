import type { DashboardStats } from '../types/dashboard.types';

export interface DashboardState {
  stats: DashboardStats | null;
  // True only while there is nothing to show yet (the very first load).
  loading: boolean;
  // True while a later reload runs. The old numbers stay on screen meanwhile.
  refreshing: boolean;
  error: string;
  // When the numbers on screen were last fetched successfully.
  updatedAt: Date | null;
}

export type DashboardAction =
  | { type: 'loadStarted' }
  | { type: 'loaded'; stats: DashboardStats; at: Date }
  | { type: 'failed'; message: string };

export function createDashboardState(): DashboardState {
  return { stats: null, loading: true, refreshing: false, error: '', updatedAt: null };
}

export function dashboardReducer(state: DashboardState, action: DashboardAction): DashboardState {
  switch (action.type) {
    case 'loadStarted':
      // Never blank the page for a refresh: only show the spinner when there is nothing to show.
      return state.stats === null
        ? { ...state, loading: true, refreshing: false }
        : { ...state, loading: false, refreshing: true };
    case 'loaded':
      return { stats: action.stats, loading: false, refreshing: false, error: '', updatedAt: action.at };
    case 'failed':
      // Keep the last good numbers and their time; only add the error.
      return { ...state, loading: false, refreshing: false, error: action.message };
  }
}
