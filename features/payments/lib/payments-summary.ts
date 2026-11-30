// ─── Payments summary cards ───────────────────────────────────────────────────
// Pure logic for the cards at the top of the Payments page: turns the totals from
// the backend into the text, value and colour of each card. The screen component
// adds the icons. No React, no network, so it can be tested directly.
// All money is in paise (whole numbers); formatRupees makes the display text.

import type { Tone } from '../../../components/shared/tone';
import { formatRupees } from '../../../utils/formatters';

/** The totals returned by GET /admin-panel/payments/summary. Money fields are in paise. */
export interface PaymentsSummary {
  total: number;
  capturedCount: number;
  collectedPaise: number;
  refundedPaise: number;
  netCollectedPaise: number;
  capturedTodayCount: number;
  collectedTodayPaise: number;
  bookingCount: number;
  bookingCollectedPaise: number;
  topupCount: number;
  topupCollectedPaise: number;
  failed: number;
  unpaid: number;
}

export type PaymentStatKey = 'net' | 'today' | 'bookings' | 'topups' | 'failed';

export interface PaymentStat {
  key: PaymentStatKey;
  label: string;
  value: string;
  caption: string;
  tone: Tone;
}

/** "1 payment", "3 payments". */
function countOf(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

export function buildPaymentStats(summary: PaymentsSummary): PaymentStat[] {
  const {
    netCollectedPaise,
    refundedPaise,
    collectedTodayPaise,
    capturedTodayCount,
    bookingCollectedPaise,
    bookingCount,
    topupCollectedPaise,
    topupCount,
    failed,
    unpaid,
  } = summary;

  return [
    {
      key: 'net',
      label: 'Net collected',
      value: formatRupees(netCollectedPaise),
      caption: refundedPaise > 0 ? `${formatRupees(refundedPaise)} refunded` : 'No refunds',
      tone: netCollectedPaise > 0 ? 'success' : 'neutral',
    },
    {
      key: 'today',
      label: 'Collected today',
      value: formatRupees(collectedTodayPaise),
      caption: capturedTodayCount > 0 ? `${countOf(capturedTodayCount, 'payment')} today` : 'No payments today',
      tone: collectedTodayPaise > 0 ? 'info' : 'neutral',
    },
    {
      key: 'bookings',
      label: 'Booking payments',
      value: formatRupees(bookingCollectedPaise),
      caption: `${countOf(bookingCount, 'payment')} captured`,
      tone: 'info',
    },
    {
      key: 'topups',
      label: 'Wallet top-ups',
      value: formatRupees(topupCollectedPaise),
      caption: countOf(topupCount, 'top-up'),
      tone: 'info',
    },
    {
      key: 'failed',
      label: 'Failed payments',
      value: String(failed),
      caption: unpaid > 0 ? `${countOf(unpaid, 'checkout')} not completed` : 'No unfinished checkouts',
      tone: failed > 0 ? 'danger' : 'success',
    },
  ];
}
