import { describe, expect, it } from 'vitest';
import { appendLedgerPage, refreshLedger } from '../../features/wallet/lib/wallet-ledger';
import type { WalletData } from '../../features/wallet/types/wallet.types';
import type { LifecycleTraceEntry } from '../../types/common.types';

function traceEntry(time: string): LifecycleTraceEntry {
  return {
    time,
    category: 'wallet',
    event_type: 'wallet.topup.requested',
    level: 'info',
    message: null,
    details: null,
    error_message: null,
  };
}

interface LedgerOptions {
  total?: number;
  balancePaise?: number;
  trace?: LifecycleTraceEntry[];
}

function ledger(ids: string[], options: LedgerOptions = {}): WalletData {
  return {
    wallet: {
      id: 'w1',
      balance_paise: options.balancePaise ?? 169000,
      is_locked: false,
      locked_reason: null,
      user_name: 'Saif',
      user_phone: '+919999999999',
    },
    transactions: ids.map((id) => ({
      id,
      type: 'debit_booking',
      amount_paise: 100,
      balance_after_paise: 0,
      description: '',
      created_at: '2026-10-18T10:00:00.000Z',
    })),
    total: options.total ?? ids.length,
    lifecycleTrace: options.trace ?? [],
  };
}

function ids(data: WalletData): string[] {
  return data.transactions.map((t) => t.id);
}

describe('appendLedgerPage', () => {
  it('puts the older page after the rows already shown', () => {
    const merged = appendLedgerPage(ledger(['a', 'b'], { total: 4 }), ledger(['c', 'd'], { total: 4 }));
    expect(ids(merged)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('skips rows that are already on screen', () => {
    const merged = appendLedgerPage(ledger(['a', 'b'], { total: 3 }), ledger(['b', 'c'], { total: 3 }));
    expect(ids(merged)).toEqual(['a', 'b', 'c']);
  });

  it('takes the balance, total and log from the newest response', () => {
    const current = ledger(['a'], { total: 4, balancePaise: 100 });
    const page = ledger(['b'], { total: 5, balancePaise: 200, trace: [traceEntry('2026-10-18T10:00:00.000Z')] });
    const merged = appendLedgerPage(current, page);
    expect(merged.wallet.balance_paise).toBe(200);
    expect(merged.total).toBe(5);
    expect(merged.lifecycleTrace).toHaveLength(1);
  });

  it('does not change the objects it was given', () => {
    const current = ledger(['a']);
    const page = ledger(['b']);
    appendLedgerPage(current, page);
    expect(ids(current)).toEqual(['a']);
    expect(ids(page)).toEqual(['b']);
  });
});

describe('refreshLedger', () => {
  it('puts new rows on top and keeps the older rows already loaded', () => {
    const merged = refreshLedger(ledger(['b', 'c', 'd', 'e'], { total: 4 }), ledger(['a', 'b', 'c'], { total: 5 }));
    expect(ids(merged)).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(merged.total).toBe(5);
  });

  it('takes the balance, total and log from the fresh response', () => {
    const current = ledger(['a'], { balancePaise: 100 });
    const fresh = ledger(['n', 'a'], { total: 2, balancePaise: 5000, trace: [traceEntry('2026-10-18T10:00:00.000Z')] });
    const merged = refreshLedger(current, fresh);
    expect(merged.wallet.balance_paise).toBe(5000);
    expect(merged.lifecycleTrace).toHaveLength(1);
  });

  it('adds nothing twice when nothing is new', () => {
    const merged = refreshLedger(ledger(['a', 'b']), ledger(['a', 'b']));
    expect(ids(merged)).toEqual(['a', 'b']);
  });

  it('keeps every page already loaded after a refresh', () => {
    const all = Array.from({ length: 60 }, (_, i) => `t${i}`);
    const merged = refreshLedger(ledger(all, { total: 60 }), ledger(all.slice(0, 50), { total: 60 }));
    expect(ids(merged)).toEqual(all);
  });
});
