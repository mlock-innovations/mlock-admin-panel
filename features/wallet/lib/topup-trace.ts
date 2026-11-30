import type { LifecycleTraceEntry } from '../../../types/common.types';
import type { WalletTransaction } from './wallet-transactions';

const REQUESTED_EVENT = 'wallet.topup.requested';
const ORDER_CREATED_EVENT = 'wallet.topup.razorpay_order_created';

function timeOf(iso: string): number {
  return new Date(iso).getTime();
}

// Wallet top-up descriptions are written by the wallet service as
// "Wallet top-up via Razorpay - payment pay_xxx, order order_xxx". This pulls out
// the order id so a transaction can be matched to its own lifecycle log rows.
export function extractOrderId(description: string): string | null {
  const match = /order (order_\w+)/.exec(description);
  return match?.[1] ?? null;
}

// Groups lifecycle log entries under the top-up transaction they belong to.
//
// `razorpay_order_created` and `credited` carry `razorpayOrderId` in their details,
// so those match directly. The `requested` step fires before the order exists and has
// no order id: it is matched to the latest unclaimed `wallet.topup.requested` row for
// the same user logged at or before the order was created. "Unclaimed" matters, so two
// top-ups close together never take the same requested row.
//
// Only credit_topup transactions are grouped. Other types have no Razorpay order to match.
export function buildTopupTraceMap(
  transactions: readonly WalletTransaction[],
  trace: readonly LifecycleTraceEntry[],
): Map<string, LifecycleTraceEntry[]> {
  const map = new Map<string, LifecycleTraceEntry[]>();
  const claimedRequested = new Set<number>();

  const topups = transactions
    .filter((tx) => tx.type === 'credit_topup')
    .sort((a, b) => timeOf(a.created_at) - timeOf(b.created_at));

  for (const tx of topups) {
    const orderId = extractOrderId(tx.description);
    if (orderId === null) continue;

    const direct = trace.filter((entry) => entry.details?.['razorpayOrderId'] === orderId);
    const matched: LifecycleTraceEntry[] = [...direct];

    const orderCreated = direct.find((entry) => entry.event_type === ORDER_CREATED_EVENT);
    if (orderCreated !== undefined) {
      const orderCreatedTime = timeOf(orderCreated.time);
      let bestIndex = -1;
      let bestTime = -Infinity;

      trace.forEach((entry, index) => {
        if (claimedRequested.has(index)) return;
        if (entry.event_type !== REQUESTED_EVENT) return;
        if (entry.user_id !== orderCreated.user_id) return;
        const time = timeOf(entry.time);
        if (time <= orderCreatedTime && time > bestTime) {
          bestTime = time;
          bestIndex = index;
        }
      });

      if (bestIndex !== -1) {
        claimedRequested.add(bestIndex);
        const requested = trace[bestIndex];
        if (requested !== undefined) matched.push(requested);
      }
    }

    matched.sort((a, b) => timeOf(a.time) - timeOf(b.time));
    map.set(tx.id, matched);
  }

  return map;
}
