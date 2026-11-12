import { describe, expect, it } from 'vitest';
import {
  amountTone,
  buildWalletTxChips,
  filterTransactions,
  hasMoreTransactions,
  matchesFilter,
  mergeTransactions,
  signedAmountLabel,
  summarizeLedger,
  transactionCountLabel,
  txDirection,
  txLabel,
  txTone,
  type WalletTransaction,
} from '../../features/wallet/lib/wallet-transactions';

function tx(id: string, type: string, amountPaise: number): WalletTransaction {
  return {
    id,
    type,
    amount_paise: amountPaise,
    balance_after_paise: 0,
    description: '',
    created_at: '2026-10-18T10:00:00.000Z',
  };
}

describe('txLabel', () => {
  it('names every transaction type the backend writes', () => {
    expect(txLabel('credit_topup')).toBe('Top-up');
    expect(txLabel('credit_refund')).toBe('Refund');
    expect(txLabel('credit_cashback')).toBe('Cashback');
    expect(txLabel('credit_admin')).toBe('Admin credit');
    expect(txLabel('debit_booking')).toBe('Booking');
    expect(txLabel('debit_admin')).toBe('Admin deduction');
    expect(txLabel('debit_booking_due')).toBe('Outstanding charge');
  });

  it('makes an unknown type readable instead of showing it raw', () => {
    expect(txLabel('credit_bonus_points')).toBe('Credit bonus points');
  });
});

describe('txDirection', () => {
  it('reads credits and debits from the type', () => {
    expect(txDirection('credit_topup')).toBe('credit');
    expect(txDirection('credit_admin')).toBe('credit');
    expect(txDirection('debit_booking')).toBe('debit');
    expect(txDirection('debit_booking_due')).toBe('debit');
  });

  it('does not guess for an unknown type', () => {
    expect(txDirection('adjustment')).toBe('unknown');
  });
});

describe('txTone', () => {
  it('gives each known type a colour that matches what it means', () => {
    expect(txTone('credit_topup')).toBe('success');
    expect(txTone('credit_cashback')).toBe('success');
    expect(txTone('credit_refund')).toBe('info');
    expect(txTone('credit_admin')).toBe('info');
    expect(txTone('debit_booking')).toBe('neutral');
    expect(txTone('debit_admin')).toBe('danger');
    expect(txTone('debit_booking_due')).toBe('warning');
  });

  it('stays neutral for an unknown type', () => {
    expect(txTone('adjustment')).toBe('neutral');
  });
});

describe('signedAmountLabel and amountTone', () => {
  it('puts a plus on credits and a minus on debits', () => {
    expect(signedAmountLabel(tx('a', 'credit_topup', 200000))).toBe('+₹2,000.00');
    expect(signedAmountLabel(tx('b', 'debit_booking', 8000))).toBe('-₹80.00');
  });

  it('shows no sign when the direction is unknown', () => {
    expect(signedAmountLabel(tx('c', 'adjustment', 500))).toBe('₹5.00');
  });

  it('colours credits green and keeps everything else calm', () => {
    expect(amountTone(tx('a', 'credit_topup', 100))).toBe('success');
    expect(amountTone(tx('b', 'debit_booking', 100))).toBe('neutral');
    expect(amountTone(tx('c', 'adjustment', 100))).toBe('neutral');
  });
});

describe('matchesFilter and filterTransactions', () => {
  it('"all" matches everything, including unknown types', () => {
    expect(matchesFilter('credit_topup', 'all')).toBe(true);
    expect(matchesFilter('adjustment', 'all')).toBe(true);
  });

  it('groups the known types into the right chips', () => {
    expect(matchesFilter('credit_topup', 'topups')).toBe(true);
    expect(matchesFilter('debit_booking', 'bookings')).toBe(true);
    expect(matchesFilter('debit_booking_due', 'bookings')).toBe(true);
    expect(matchesFilter('credit_refund', 'refunds')).toBe(true);
    expect(matchesFilter('credit_cashback', 'refunds')).toBe(true);
    expect(matchesFilter('credit_admin', 'admin')).toBe(true);
    expect(matchesFilter('debit_admin', 'admin')).toBe(true);
  });

  it('keeps types out of chips they do not belong to', () => {
    expect(matchesFilter('credit_topup', 'bookings')).toBe(false);
    expect(matchesFilter('debit_admin', 'refunds')).toBe(false);
    expect(matchesFilter('adjustment', 'admin')).toBe(false);
  });

  it('filters rows and keeps their order', () => {
    const rows = [tx('1', 'debit_booking', 100), tx('2', 'credit_topup', 200), tx('3', 'debit_booking', 300)];
    expect(filterTransactions(rows, 'bookings').map((r) => r.id)).toEqual(['1', '3']);
    expect(filterTransactions(rows, 'all')).toHaveLength(3);
  });
});

describe('buildWalletTxChips', () => {
  const rows = [
    tx('1', 'debit_booking', 100),
    tx('2', 'credit_topup', 200),
    tx('3', 'debit_booking', 300),
    tx('4', 'adjustment', 400),
  ];

  it('lists the chips in a fixed order', () => {
    const chips = buildWalletTxChips(rows, true);
    expect(chips.map((c) => c.value)).toEqual(['all', 'topups', 'bookings', 'refunds', 'admin']);
    expect(chips.map((c) => c.label)).toEqual(['All', 'Top-ups', 'Bookings', 'Refunds & cashback', 'Admin']);
  });

  it('shows counts when every row is loaded', () => {
    const chips = buildWalletTxChips(rows, true);
    expect(chips.map((c) => c.count)).toEqual([4, 1, 2, 0, 0]);
  });

  it('hides counts while only some rows are loaded, so they cannot mislead', () => {
    const chips = buildWalletTxChips(rows, false);
    expect(chips[0]).not.toHaveProperty('count');
    expect(chips.every((c) => c.count === undefined)).toBe(true);
  });
});

describe('mergeTransactions', () => {
  it('adds new rows after the existing ones and skips duplicates', () => {
    const existing = [tx('a', 'debit_booking', 1), tx('b', 'debit_booking', 2)];
    const incoming = [tx('b', 'debit_booking', 2), tx('c', 'credit_topup', 3)];
    expect(mergeTransactions(existing, incoming).map((r) => r.id)).toEqual(['a', 'b', 'c']);
  });

  it('does not change the arrays it was given', () => {
    const existing = [tx('a', 'debit_booking', 1)];
    const incoming = [tx('b', 'debit_booking', 2)];
    mergeTransactions(existing, incoming);
    expect(existing).toHaveLength(1);
    expect(incoming).toHaveLength(1);
  });
});

describe('hasMoreTransactions', () => {
  it('is true only while fewer rows are loaded than exist', () => {
    expect(hasMoreTransactions(20, 54)).toBe(true);
    expect(hasMoreTransactions(54, 54)).toBe(false);
    expect(hasMoreTransactions(0, 0)).toBe(false);
    expect(hasMoreTransactions(60, 54)).toBe(false);
  });
});

describe('summarizeLedger', () => {
  it('adds up money in and out once every row is loaded', () => {
    const rows = [
      tx('1', 'credit_topup', 200000),
      tx('2', 'credit_admin', 5000),
      tx('3', 'debit_booking', 8000),
      tx('4', 'debit_admin', 3000),
    ];
    expect(summarizeLedger(rows, 4)).toEqual({ addedPaise: 205000, spentPaise: 11000 });
  });

  it('returns zeros for a wallet with no transactions', () => {
    expect(summarizeLedger([], 0)).toEqual({ addedPaise: 0, spentPaise: 0 });
  });

  it('returns null while rows are still missing, so a partial sum is never shown', () => {
    expect(summarizeLedger([tx('1', 'credit_topup', 100)], 5)).toBeNull();
  });

  it('returns null when a row has an unknown type, because its direction is not known', () => {
    expect(summarizeLedger([tx('1', 'adjustment', 100)], 1)).toBeNull();
  });
});

describe('transactionCountLabel', () => {
  it('describes what is on screen', () => {
    expect(transactionCountLabel(0, 0)).toBe('No transactions yet');
    expect(transactionCountLabel(1, 1)).toBe('1 transaction');
    expect(transactionCountLabel(54, 54)).toBe('54 transactions');
    expect(transactionCountLabel(1200, 1200)).toBe('1,200 transactions');
    expect(transactionCountLabel(20, 54)).toBe('Showing 20 of 54');
  });
});
