// ─── Bookings API ─────────────────────────────────────────────────────────────
// All HTTP calls for the bookings feature.
// This is the ONLY file in this feature that calls fetch.
// Hooks call these functions. Components never call fetch directly.

import type {
  Booking,
  BookingWithEvents,
  BookingListResponse,
  BookingFilters,
  CancelBookingPayload,
  ForceCompletePayload,
  ForceUnlockPayload,
  ReassignLockerPayload,
} from '../types/booking.types';
import { DEFAULT_PAGE_SIZE } from '@/utils/constants';

// ── Helpers ───────────────────────────────────────────────────────────────────

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.status === 401) {
    window.location.href = '/login';
    throw new Error('Unauthenticated');
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { error?: string };
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

// ── List ──────────────────────────────────────────────────────────────────────

export async function fetchBookings(
  filters: BookingFilters,
  page: number,
  pageSize: number = DEFAULT_PAGE_SIZE
): Promise<BookingListResponse> {
  const params = new URLSearchParams();

  if (filters.status)   params.set('status', filters.status);
  if (filters.fromDate) params.set('fromDate', filters.fromDate);
  if (filters.toDate)   params.set('toDate', filters.toDate);
  if (filters.search) {
    const isInvoice = filters.search.toUpperCase().startsWith('MLK-');
    params.set(isInvoice ? 'invoiceNumber' : 'search', filters.search);
  }

  params.set('limit', String(pageSize));
  params.set('offset', String(page * pageSize));

  const res = await fetch(`/api/admin/bookings?${params.toString()}`);
  const json = await handleResponse<BookingListResponse | Booking[]>(res);

  // Handle both response shapes from the backend
  if (Array.isArray(json)) {
    return { data: json, total: json.length };
  }
  return json;
}

// ── Detail ────────────────────────────────────────────────────────────────────

export async function fetchBookingDetail(
  bookingId: string
): Promise<BookingWithEvents> {
  const res = await fetch(`/api/admin/bookings/${bookingId}`);
  return handleResponse<BookingWithEvents>(res);
}

// ── Cancel ────────────────────────────────────────────────────────────────────

export async function cancelBooking(
  bookingId: string,
  payload: CancelBookingPayload
): Promise<void> {
  const res = await fetch(`/api/admin/bookings/${bookingId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  await handleResponse<unknown>(res);
}

// ── Force Complete ────────────────────────────────────────────────────────────

export async function forceCompleteBooking(
  bookingId: string,
  payload: ForceCompletePayload
): Promise<void> {
  const res = await fetch(`/api/admin/bookings/${bookingId}/force-complete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  await handleResponse<unknown>(res);
}

// ── Force Unlock ──────────────────────────────────────────────────────────────

export async function forceUnlockBooking(
  bookingId: string,
  payload: ForceUnlockPayload
): Promise<void> {
  const res = await fetch(`/api/admin/bookings/${bookingId}/force-unlock`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  await handleResponse<unknown>(res);
}

// ── Reassign Locker ───────────────────────────────────────────────────────────

export async function reassignBookingLocker(
  bookingId: string,
  payload: ReassignLockerPayload
): Promise<void> {
  const res = await fetch(`/api/admin/bookings/${bookingId}/reassign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  await handleResponse<unknown>(res);
}
