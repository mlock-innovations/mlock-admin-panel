import { describe, expect, it } from 'vitest';
import { WALLET_TABS, buildWalletTabLabels, pendingDueCount } from '../../features/wallet/lib/wallet-tabs';

describe('WALLET_TABS', () => {
  it('lists the tabs in order, with Transactions first', () => {
    expect([...WALLET_TABS]).toEqual(['transactions', 'charges', 'actions']);
  });
});

describe('pendingDueCount', () => {
  it('is nothing while the charges are not loaded', () => {
    expect(pendingDueCount(null)).toBeNull();
  });

  it('is zero when there are no charges', () => {
    expect(pendingDueCount({ dues: [] })).toBe(0);
  });

  it('counts only the pending charges', () => {
    const data = { dues: [{ status: 'pending' as const }, { status: 'cleared' as const }, { status: 'waived' as const }, { status: 'pending' as const }] };
    expect(pendingDueCount(data)).toBe(2);
  });
});

describe('buildWalletTabLabels', () => {
  it('shows the transaction total and the pending count', () => {
    expect(buildWalletTabLabels({ transactionTotal: 34, pendingCount: 2 })).toEqual({
      transactions: 'Transactions (34)',
      charges: 'Charges (2 pending)',
      actions: 'Actions',
    });
  });

  it('leaves the number off Charges when nothing is pending', () => {
    expect(buildWalletTabLabels({ transactionTotal: 5, pendingCount: 0 }).charges).toBe('Charges');
  });

  it('leaves the numbers off while they are not known', () => {
    const labels = buildWalletTabLabels({ transactionTotal: null, pendingCount: null });
    expect(labels.transactions).toBe('Transactions');
    expect(labels.charges).toBe('Charges');
  });

  it('formats a large total with separators', () => {
    expect(buildWalletTabLabels({ transactionTotal: 12345, pendingCount: 0 }).transactions).toBe('Transactions (12,345)');
  });
});
