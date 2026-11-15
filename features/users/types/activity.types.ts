// ─── User Activity Types ────────────────────────────────────────────────────
// Shapes returned by the two per-user analytics endpoints, surfaced in the
// UserDetailPanel's Activity section.

export interface UserActivityEvent {
  time: string;
  event_type: string;
  session_id: string | null;
  station_id: string | null;
  locker_id: string | null;
  booking_id: string | null;
  properties: Record<string, unknown> | null;
  platform: string | null;
  app_version: string | null;
}

export interface UserEventTypeCount {
  event_type: string;
  count: number;
}

import type { BookingTimeBucket } from '@/types/common.types';
export type { BookingTimeBucket };

export interface UserActivityResponse {
  userId: string;
  from: string;
  to: string;
  activity: UserActivityEvent[];
  eventCounts: UserEventTypeCount[];
}

export interface BookingTimeDistributionResponse {
  userId: string;
  from: string;
  to: string;
  stationId: string | null;
  distribution: BookingTimeBucket[];
}

/** One calendar day (India time) on which the customer made at least one booking. */
export interface UserCalendarDay {
  /** YYYY-MM-DD */
  date: string;
  booking_count: number;
}

export interface UserBookingCalendarResponse {
  userId: string;
  year: number;
  /** 1 to 12 */
  month: number;
  /** Only days with at least one booking appear here; the grid fills the other days with zero. */
  days: UserCalendarDay[];
}
