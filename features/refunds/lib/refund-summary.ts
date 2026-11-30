import type { Tone } from '../../../components/shared/tone';
import { formatNumber, formatRupees } from '../../../utils/formatters';

export interface StatusTotals {
  count: number;
  totalPaise: number;
}

export interface RefundSummaryTotals {
  pending: StatusTotals;
  processed: StatusTotals;
  failed: StatusTotals;
  // Of the failed refunds, those already paid into the customer wallet instead. Nothing more needs doing for these.
  failedReplaced: StatusTotals;
  // Every status together, including any status this page does not know about yet.
  totalCount: number;
  totalPaise: number;
}

export type RefundStatKey = 'pending' | 'processed' | 'failed' | 'all';

export interface RefundStat {
  key: RefundStatKey;
  label: string;
  value: string;
  caption: string;
  tone: Tone;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// The database sends money sums as text (a SQL bigint). Only a whole, non-negative,
// safely sized number, or text made only of digits, is accepted. Anything else is 0, never NaN.
function toWholeNumber(value: unknown): number {
  if (typeof value === 'number') {
    return Number.isSafeInteger(value) && value >= 0 ? value : 0;
  }
  if (typeof value === 'string' && /^\d+$/.test(value)) {
    const parsed = Number(value);
    return Number.isSafeInteger(parsed) ? parsed : 0;
  }
  return 0;
}

export function parseRefundSummary(raw: unknown, replacedFailed?: unknown): RefundSummaryTotals {
  const result: RefundSummaryTotals = {
    pending: { count: 0, totalPaise: 0 },
    processed: { count: 0, totalPaise: 0 },
    failed: { count: 0, totalPaise: 0 },
    failedReplaced: { count: 0, totalPaise: 0 },
    totalCount: 0,
    totalPaise: 0,
  };
  if (!isRecord(raw)) return result;
  if (isRecord(replacedFailed)) {
    result.failedReplaced = { count: toWholeNumber(replacedFailed['count']), totalPaise: toWholeNumber(replacedFailed['total_paise']) };
  }

  for (const [status, entry] of Object.entries(raw)) {
    if (!isRecord(entry)) continue;
    const count = toWholeNumber(entry['count']);
    const totalPaise = toWholeNumber(entry['total_paise']);
    result.totalCount += count;
    result.totalPaise += totalPaise;
    if (status === 'pending' || status === 'processed' || status === 'failed') {
      result[status] = { count, totalPaise };
    }
  }
  return result;
}

// The backend sends at most the 20 newest failed refunds, so say so when there are more.
export function failedListNotice(shown: number, totalFailed: number): string | null {
  if (shown <= 0 || totalFailed <= shown) return null;
  return `Showing the latest ${shown} of ${totalFailed} failed refunds`;
}

// The failed refunds nobody has dealt with yet: all failed ones minus those already paid into the wallet instead.
export function failedNeedingAttention(totals: RefundSummaryTotals): StatusTotals {
  return {
    count: Math.max(0, totals.failed.count - totals.failedReplaced.count),
    totalPaise: Math.max(0, totals.failed.totalPaise - totals.failedReplaced.totalPaise),
  };
}

function failedCaption(totals: RefundSummaryTotals): string {
  const open = failedNeedingAttention(totals);
  const handled = totals.failedReplaced.count;
  if (totals.failed.count === 0) return 'No failed refunds';
  if (open.count === 0) return 'All handled by wallet refunds';
  const base = `${formatRupees(open.totalPaise)} not returned, needs attention`;
  return handled > 0 ? `${base}. ${formatNumber(handled)} already handled by wallet refunds.` : base;
}

export function buildRefundStats(totals: RefundSummaryTotals): RefundStat[] {
  const { pending, processed, failed } = totals;
  const needsAttention = failedNeedingAttention(totals);
  return [
    {
      key: 'pending',
      label: 'Pending',
      value: formatNumber(pending.count),
      caption: pending.count === 0 ? 'Nothing waiting' : `${formatRupees(pending.totalPaise)} waiting for Razorpay`,
      tone: pending.count > 0 ? 'warning' : 'neutral',
    },
    {
      key: 'processed',
      label: 'Processed',
      value: formatNumber(processed.count),
      caption: processed.count === 0 ? 'None yet' : `${formatRupees(processed.totalPaise)} processed. Bank refunds can take 5\u20137 working days to arrive.`,
      tone: processed.count > 0 ? 'success' : 'neutral',
    },
    {
      key: 'failed',
      label: 'Failed',
      value: formatNumber(failed.count),
      caption: failedCaption(totals),
      tone: needsAttention.count > 0 ? 'danger' : 'neutral',
    },
    {
      key: 'all',
      label: 'All refunds',
      value: formatNumber(totals.totalCount),
      caption: `${formatRupees(totals.totalPaise)} across all refunds`,
      tone: 'neutral',
    },
  ];
}
