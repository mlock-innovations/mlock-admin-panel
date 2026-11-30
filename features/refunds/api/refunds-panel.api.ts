import { parseRefundSummary, type RefundSummaryTotals } from '../lib/refund-summary';
import { buildRefundsQuery, type RefundsQueryFilters } from '../lib/refunds-query';
import type { Refund } from '../types/refund.types';
import type { RefundDetail } from '../types/refund-detail.types';

interface ErrorBody {
  error?: string;
}

async function requestJson(url: string): Promise<unknown> {
  const res = await fetch(url);
  if (res.status === 401) {
    window.location.href = '/login';
    throw new Error('Unauthenticated');
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as ErrorBody;
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<unknown>;
}

export interface RefundListPage {
  rows: Refund[];
  total: number;
}

export async function fetchRefundList(filters: RefundsQueryFilters, page: number, pageSize: number): Promise<RefundListPage> {
  const body = (await requestJson(`/api/admin/refunds?${buildRefundsQuery(filters, page, pageSize)}`)) as { data?: Refund[]; total?: number };
  return {
    rows: Array.isArray(body.data) ? body.data : [],
    total: typeof body.total === 'number' ? body.total : 0,
  };
}

// The totals for the cards above the list. The numbers are checked and converted in parseRefundSummary.
export async function fetchRefundTotals(): Promise<RefundSummaryTotals> {
  const body = (await requestJson('/api/admin/refunds/summary')) as { data?: { summary?: unknown; replaced_failed?: unknown } };
  return parseRefundSummary(body.data?.summary, body.data?.replaced_failed);
}

export async function fetchRefundDetail(refundId: string): Promise<RefundDetail> {
  const body = (await requestJson(`/api/admin/refunds/${encodeURIComponent(refundId)}`)) as { data?: RefundDetail };
  if (!body.data) throw new Error('Refund not found');
  return body.data;
}
