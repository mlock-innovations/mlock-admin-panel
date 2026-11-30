import { describe, expect, it } from 'vitest';
import {
  WALLET_CAP_PAISE,
  buildWalletStats,
  walletOwnerDetail,
  walletOwnerName,
  type WalletStat,
  type WalletStatKey,
  type WalletStatsInput,
} from '../../features/wallet/lib/wallet-overview';
import type { WalletTransaction } from '../../features/wallet/lib/wallet-transactions';

const NEWEST: WalletTransaction = {
  id: 't1',
  type: 'debit_booking',
  amount_paise: 8000,
  balance_after_paise: 169000,
  description: 'Booking payment',
  created_at: '2026-10-18T10:00:00.000Z',
};

function input(overrides: Partial<WalletStatsInput> = {}): WalletStatsInput {
  return {
    wallet: { balance_paise: 169000, is_locked: false, locked_reason: null },
    total: 14,
    transactions: [NEWEST],
    pendingDuesPaise: 0,
    ...overrides,
  };
}

function stat(stats: WalletStat[], key: WalletStatKey): WalletStat {
  const found = stats.find((item) => item.key === key);
  if (found === undefined) throw new Error(`No stat with key ${key}`);
  return found;
}

describe('WALLET_CAP_PAISE', () => {
  it('is the 2,000 rupee limit', () => {
    expect(WALLET_CAP_PAISE).toBe(200000);
  });
});

describe('buildWalletStats: shape', () => {
  it('builds the four cards in a fixed order', () => {
    const stats = buildWalletStats(input());
    expect(stats.map((s) => s.key)).toEqual(['balance', 'outstanding', 'transactions', 'status']);
    expect(stats.map((s) => s.label)).toEqual(['Balance', 'Outstanding charges', 'Transactions', 'Wallet status']);
  });
});

describe('buildWalletStats: balance', () => {
  it('shows the balance and its share of the limit', () => {
    expect(stat(buildWalletStats(input()), 'balance')).toEqual({
      key: 'balance',
      label: 'Balance',
      value: '₹1,690.00',
      caption: '85% of ₹2,000.00 limit',
      tone: 'success',
    });
  });

  it('is calm when the wallet is empty', () => {
    expect(stat(buildWalletStats(input({ wallet: { balance_paise: 0, is_locked: false, locked_reason: null } })), 'balance')).toMatchObject({
      value: '₹0.00',
      caption: '0% of ₹2,000.00 limit',
      tone: 'neutral',
    });
  });

  it('warns when the wallet is full, because it cannot take more money', () => {
    expect(stat(buildWalletStats(input({ wallet: { balance_paise: 200000, is_locked: false, locked_reason: null } })), 'balance')).toMatchObject({
      value: '₹2,000.00',
      caption: '100% of ₹2,000.00 limit',
      tone: 'warning',
    });
  });
});

describe('buildWalletStats: outstanding charges', () => {
  it('is green when nothing is pending', () => {
    expect(stat(buildWalletStats(input({ pendingDuesPaise: 0 })), 'outstanding')).toMatchObject({
      value: '₹0.00',
      caption: 'Nothing pending',
      tone: 'success',
    });
  });

  it('warns that a pending charge blocks new bookings', () => {
    expect(stat(buildWalletStats(input({ pendingDuesPaise: 5000 })), 'outstanding')).toMatchObject({
      value: '₹50.00',
      caption: 'Blocks new bookings',
      tone: 'warning',
    });
  });

  it('shows a dash rather than a made-up zero when the charges could not be loaded', () => {
    expect(stat(buildWalletStats(input({ pendingDuesPaise: null })), 'outstanding')).toMatchObject({
      value: '—',
      caption: 'Not available',
      tone: 'neutral',
    });
  });
});

describe('buildWalletStats: transactions', () => {
  it('shows the total and the date of the newest one', () => {
    expect(stat(buildWalletStats(input()), 'transactions')).toMatchObject({
      value: '14',
      caption: 'Last on 18 Oct 2026',
      tone: 'info',
    });
  });

  it('says so when there is no activity', () => {
    expect(stat(buildWalletStats(input({ total: 0, transactions: [] })), 'transactions')).toMatchObject({
      value: '0',
      caption: 'No activity yet',
    });
  });

  it('does not invent a date when the rows are not loaded', () => {
    expect(stat(buildWalletStats(input({ total: 3, transactions: [] })), 'transactions')).toMatchObject({
      value: '3',
      caption: 'All time',
    });
  });
});

describe('buildWalletStats: wallet status', () => {
  it('is green when the wallet works', () => {
    expect(stat(buildWalletStats(input()), 'status')).toMatchObject({
      value: 'Active',
      caption: 'Working normally',
      tone: 'success',
    });
  });

  it('shows the lock reason when locked', () => {
    const locked = { balance_paise: 169000, is_locked: true, locked_reason: 'Fraud review' };
    expect(stat(buildWalletStats(input({ wallet: locked })), 'status')).toMatchObject({
      value: 'Locked',
      caption: 'Fraud review',
      tone: 'danger',
    });
  });

  it('says when a locked wallet has no recorded reason', () => {
    const locked = { balance_paise: 169000, is_locked: true, locked_reason: null };
    expect(stat(buildWalletStats(input({ wallet: locked })), 'status')).toMatchObject({
      value: 'Locked',
      caption: 'No reason recorded',
    });
  });
});

describe('walletOwnerName', () => {
  it('uses the name, trimmed, or a placeholder when it is missing', () => {
    expect(walletOwnerName('Saif')).toBe('Saif');
    expect(walletOwnerName('  Saif  ')).toBe('Saif');
    expect(walletOwnerName('')).toBe('Unnamed user');
    expect(walletOwnerName(null)).toBe('Unnamed user');
    expect(walletOwnerName(undefined)).toBe('Unnamed user');
  });
});

describe('walletOwnerDetail', () => {
  const USER_ID = '28f08af4-7674-4c8a-a653-b458f3c13246';

  it('joins the phone number and the short user id', () => {
    expect(walletOwnerDetail('+919999999999', USER_ID)).toBe('+919999999999 · F3C13246');
  });

  it('shows just the short id when there is no phone number', () => {
    expect(walletOwnerDetail('', USER_ID)).toBe('F3C13246');
    expect(walletOwnerDetail(null, USER_ID)).toBe('F3C13246');
  });
});
