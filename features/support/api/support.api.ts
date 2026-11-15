import { DEFAULT_PAGE_SIZE } from '@/utils/constants';
import { buildTicketQuery, type SupportFilters } from '../lib/support-query';
import type { Ticket, TicketListResponse, TicketSummary, UpdateTicketPayload } from '../types/support.types';

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.status === 401) { window.location.href = '/login'; throw new Error('Unauthenticated'); }
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { error?: string };
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function fetchTickets(filters: SupportFilters, page: number, pageSize = DEFAULT_PAGE_SIZE): Promise<TicketListResponse> {
  const res = await fetch(`/api/admin/support?${buildTicketQuery(filters, page, pageSize).toString()}`);
  return handleResponse<TicketListResponse>(res);
}

export async function fetchSummary(): Promise<TicketSummary> {
  const res = await fetch('/api/admin/support/summary');
  return handleResponse<TicketSummary>(res);
}

export async function fetchTicket(ticketId: string): Promise<Ticket> {
  const res = await fetch(`/api/admin/support/${encodeURIComponent(ticketId)}`);
  return handleResponse<Ticket>(res);
}

export async function updateTicket(ticketId: string, payload: UpdateTicketPayload): Promise<void> {
  const res = await fetch(`/api/admin/support/${encodeURIComponent(ticketId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  await handleResponse<unknown>(res);
}
