import type { BookingListResponse } from '@/features/bookings/types/booking.types';
import { istDayWindow } from '../lib/booking-calendar';

// A single customer rarely books this many times in one day; the hook shows a note if there are more.
export const DAY_BOOKINGS_LIMIT = 50;

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.status === 401) {
    window.location.href = '/login';
    throw new Error('Unauthenticated');
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

/**
 * The bookings one customer made on one calendar day (India time, YYYY-MM-DD). The server filters on the
 * time the booking was created, so this can include bookings that expired or were cancelled before payment.
 */
export async function fetchUserBookingsOnDay(userId: string, date: string): Promise<BookingListResponse> {
  const period = istDayWindow(date);
  if (period === null) throw new Error('That is not a valid date');
  const params = new URLSearchParams({
    userId,
    fromDate: period.fromDate,
    toDate: period.toDate,
    limit: String(DAY_BOOKINGS_LIMIT),
    offset: '0',
  });
  const res = await fetch(`/api/admin/bookings?${params.toString()}`);
  return handleResponse<BookingListResponse>(res);
}
