// ─── Booking Types ────────────────────────────────────────────────────────────
// All TypeScript interfaces for the bookings feature.
// No logic here — only type definitions.

import type { BookingStatus } from '@/utils/constants';

export interface Booking {
  id: string;
  invoice_number: string;
  user_id: string;
  user_name: string;
  user_phone: string;
  station_id: string;
  station_name: string;
  locker_id: string;
  locker_number: string;
  locker_size: string;
  status: BookingStatus;
  scheduled_start: string;
  scheduled_end: string;
  duration_minutes: number;
  base_amount_paise: number;
  discount_paise: number;
  wallet_amount_paise: number;
  final_amount_paise: number;
  cancellation_reason: string | null;
  cancelled_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface BookingDetail extends Booking {
  physical_position: string | null;
}

export interface BookingEvent {
  id: string;
  event_type: string;
  from_status: string | null;
  to_status: string | null;
  triggered_by: string;
  actor_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface BookingWithEvents {
  booking: BookingDetail;
  events: BookingEvent[];
}

export interface BookingFilters {
  [key: string]: string;
  status: string;
  fromDate: string;
  toDate: string;
  search: string;
}

export interface BookingListResponse {
  data: Booking[];
  total: number;
}

// Override action payloads
export interface CancelBookingPayload {
  reason: string;
}

export interface ForceCompletePayload {
  reason: string;
}

export interface ForceUnlockPayload {
  reason: string;
  admin_note: string;
}

export interface ReassignLockerPayload {
  new_locker_id: string;
  reason: string;
}
