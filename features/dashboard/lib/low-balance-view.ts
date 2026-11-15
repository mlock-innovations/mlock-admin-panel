// Which state the "Low wallet balance" card shows. Pure logic, no React, so it can be tested directly.
//   loading : the very first load is running and nothing is on screen yet
//   list    : there are users to show (kept on screen during a refresh, and when a refresh fails)
//   error   : the load failed and there is nothing to show - never pretend nobody is low
//   empty   : the load worked and nobody is low

export type LowBalanceMode = 'loading' | 'error' | 'empty' | 'list';

export interface LowBalanceState {
  loading: boolean;
  error: string;
  count: number;
}

export function lowBalanceMode(state: LowBalanceState): LowBalanceMode {
  if (state.count > 0) return 'list';
  if (state.loading) return 'loading';
  return state.error ? 'error' : 'empty';
}
