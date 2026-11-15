import { describe, expect, it } from 'vitest';
import type { UsersSummary } from '../../features/users/lib/users-summary';
import { buildWalletsListStats } from '../../features/wallet/lib/wallets-list-stats';

function summary(overrides: Partial<UsersSummary>): UsersSummary {
  return {
    total: 20,
    active: 18,
    suspended: 2,
    newThisWeek: 3,
    incompleteSignups: 1,
    walletHeldPaise: 150000,
    walletHolders: 5,
    ...overrides,
  };
}

function stat(stats: ReturnType<typeof buildWalletsListStats>, key: string) {
  const found = stats.find((item) => item.key === key);
  if (found === undefined) throw new Error(`No stat with key ${key}`);
  return found;
}

describe('buildWalletsListStats', () => {
  it('returns the four cells in order', () => {
    expect(buildWalletsListStats(summary({})).map((item) => item.key)).toEqual(['held', 'holders', 'average', 'limit']);
  });

  it('shows the total held and how many customers hold it', () => {
    const held = stat(buildWalletsListStats(summary({})), 'held');
    expect(held.value).toBe('₹1,500.00');
    expect(held.caption).toBe('5 customers hold a balance');
    expect(held.tone).toBe('info');
  });

  it('uses the singular for exactly one holder', () => {
    const held = stat(buildWalletsListStats(summary({ walletHolders: 1, walletHeldPaise: 20000 })), 'held');
    expect(held.caption).toBe('1 customer holds a balance');
  });

  it('shows how many customers have a balance and their share of all customers', () => {
    const holders = stat(buildWalletsListStats(summary({})), 'holders');
    expect(holders.value).toBe('5');
    expect(holders.caption).toBe('25% of all customers');
  });

  it('works out the average balance per holder', () => {
    const average = stat(buildWalletsListStats(summary({})), 'average');
    expect(average.value).toBe('₹300.00');
    expect(average.caption).toBe('per customer holding a balance');
  });

  it('rounds the average to whole paise', () => {
    const average = stat(buildWalletsListStats(summary({ walletHeldPaise: 100000, walletHolders: 3 })), 'average');
    expect(average.value).toBe('₹333.33');
  });

  it('shows the wallet limit', () => {
    const limit = stat(buildWalletsListStats(summary({})), 'limit');
    expect(limit.value).toBe('₹2,000.00');
    expect(limit.caption).toBe('Most a wallet can hold');
  });

  it('shows a dash for the average and a neutral total when nobody holds a balance', () => {
    const stats = buildWalletsListStats(summary({ walletHeldPaise: 0, walletHolders: 0 }));
    expect(stat(stats, 'average').value).toBe('—');
    expect(stat(stats, 'average').caption).toBe('No balances yet');
    expect(stat(stats, 'held').tone).toBe('neutral');
    expect(stat(stats, 'held').value).toBe('₹0.00');
  });

  it('shows 0% instead of dividing by zero when there are no customers', () => {
    const holders = stat(buildWalletsListStats(summary({ total: 0, walletHolders: 0, walletHeldPaise: 0 })), 'holders');
    expect(holders.caption).toBe('0% of all customers');
  });
});
