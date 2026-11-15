import { describe, expect, it } from 'vitest';
import { buildTopupTraceMap, extractOrderId } from '../../features/wallet/lib/topup-trace';
import type { WalletTransaction } from '../../features/wallet/lib/wallet-transactions';
import type { LifecycleTraceEntry } from '../../types/common.types';

const REQUESTED = 'wallet.topup.requested';
const ORDER_CREATED = 'wallet.topup.razorpay_order_created';
const CREDITED = 'wallet.topup.credited';

function topup(id: string, orderId: string | null, createdAt: string): WalletTransaction {
  const tail = orderId === null ? '' : `, order ${orderId}`;
  return {
    id,
    type: 'credit_topup',
    amount_paise: 10000,
    balance_after_paise: 10000,
    description: `Wallet top-up via Razorpay - payment pay_${id}${tail}`,
    created_at: createdAt,
  };
}

function entry(
  time: string,
  eventType: string,
  details: Record<string, unknown> | null = null,
  userId = 'u1',
): LifecycleTraceEntry {
  return {
    time,
    category: 'wallet',
    event_type: eventType,
    level: 'info',
    user_id: userId,
    message: null,
    details,
    error_message: null,
  };
}

describe('extractOrderId', () => {
  it('reads the Razorpay order id from a top-up description', () => {
    expect(extractOrderId('Wallet top-up via Razorpay - payment pay_abc, order order_XyZ12')).toBe('order_XyZ12');
  });

  it('returns null when the description has no order id', () => {
    expect(extractOrderId('Booking payment 8111051f')).toBeNull();
  });
});

describe('buildTopupTraceMap', () => {
  it('groups the steps of one top-up and sorts them by time', () => {
    const trace = [
      entry('2026-10-18T10:01:00.000Z', CREDITED, { razorpayOrderId: 'order_A' }),
      entry('2026-10-18T10:00:05.000Z', ORDER_CREATED, { razorpayOrderId: 'order_A' }),
      entry('2026-10-18T10:02:00.000Z', ORDER_CREATED, { razorpayOrderId: 'order_B' }),
      entry('2026-10-18T10:00:00.000Z', REQUESTED),
    ];
    const map = buildTopupTraceMap([topup('A', 'order_A', '2026-10-18T10:01:00.000Z')], trace);
    expect(map.get('A')?.map((e) => e.event_type)).toEqual([REQUESTED, ORDER_CREATED, CREDITED]);
  });

  it('does not let two close top-ups take the same requested step', () => {
    const trace = [
      entry('2026-10-18T10:00:00.000Z', REQUESTED),
      entry('2026-10-18T10:00:30.000Z', REQUESTED),
      entry('2026-10-18T10:00:05.000Z', ORDER_CREATED, { razorpayOrderId: 'order_A' }),
      entry('2026-10-18T10:00:40.000Z', ORDER_CREATED, { razorpayOrderId: 'order_B' }),
    ];
    const transactions = [
      topup('B', 'order_B', '2026-10-18T10:02:00.000Z'),
      topup('A', 'order_A', '2026-10-18T10:01:00.000Z'),
    ];
    const map = buildTopupTraceMap(transactions, trace);
    expect(map.get('A')?.map((e) => e.time)).toEqual(['2026-10-18T10:00:00.000Z', '2026-10-18T10:00:05.000Z']);
    expect(map.get('B')?.map((e) => e.time)).toEqual(['2026-10-18T10:00:30.000Z', '2026-10-18T10:00:40.000Z']);
  });

  it('ignores requested steps that belong to another user', () => {
    const trace = [
      entry('2026-10-18T10:00:00.000Z', REQUESTED, null, 'u2'),
      entry('2026-10-18T10:00:05.000Z', ORDER_CREATED, { razorpayOrderId: 'order_A' }),
    ];
    const map = buildTopupTraceMap([topup('A', 'order_A', '2026-10-18T10:01:00.000Z')], trace);
    expect(map.get('A')?.map((e) => e.event_type)).toEqual([ORDER_CREATED]);
  });

  it('ignores requested steps logged after the order was created', () => {
    const trace = [
      entry('2026-10-18T10:00:05.000Z', ORDER_CREATED, { razorpayOrderId: 'order_A' }),
      entry('2026-10-18T10:00:10.000Z', REQUESTED),
    ];
    const map = buildTopupTraceMap([topup('A', 'order_A', '2026-10-18T10:01:00.000Z')], trace);
    expect(map.get('A')?.map((e) => e.event_type)).toEqual([ORDER_CREATED]);
  });

  it('only groups top-ups, and skips a top-up whose description has no order id', () => {
    const booking: WalletTransaction = {
      id: 'D',
      type: 'debit_booking',
      amount_paise: 100,
      balance_after_paise: 0,
      description: 'Booking payment, order order_A',
      created_at: '2026-10-18T10:01:00.000Z',
    };
    const map = buildTopupTraceMap([booking, topup('N', null, '2026-10-18T10:03:00.000Z')], []);
    expect(map.has('D')).toBe(false);
    expect(map.has('N')).toBe(false);
  });

  it('gives a top-up with an order id but no log entries an empty list', () => {
    const map = buildTopupTraceMap([topup('A', 'order_A', '2026-10-18T10:01:00.000Z')], []);
    expect(map.get('A')).toEqual([]);
  });
});
