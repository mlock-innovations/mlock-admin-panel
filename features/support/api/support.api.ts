import type { TicketListResponse, SupportFilters, UpdateTicketPayload } from '../types/support.types';
import { DEFAULT_PAGE_SIZE } from '@/utils/constants';

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.status === 401) { window.location.href = '/login'; throw new Error('Unauthenticated'); }
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { error?: string };
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function fetchTickets(filters: SupportFilters, page: number, pageSize = DEFAULT_PAGE_SIZE): Promise<TicketListResponse> {
  const params = new URLSearchParams({ limit: String(pageSize), offset: String(page * pageSize) });
  if (filters.status) params.set('status', filters.status);
  if (filters.priority) params.set('priority', filters.priority);
  const res = await fetch(`/api/admin/support?${params.toString()}`);
  return handleResponse<TicketListResponse>(res);
}

export async function updateTicket(ticketId: string, payload: UpdateTicketPayload): Promise<void> {
  const res = await fetch(`/api/admin/support/${ticketId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  await handleResponse<unknown>(res);
}
