// ─── Booking Types ────────────────────────────────────────────────────────────
// All TypeScript interfaces for the bookings feature.
// No logic here — only type definitions.
// The fields below match what the backend really returns: the list query in
// bookings-admin.routes.ts, and the detail query, which selects every booking column.

import type { BookingStatus } from '@/utils/constants';
import type { LifecycleTraceEntry } from '@/types/common.types';

// One row of the bookings list.
export interface Booking {
  id: string;
  invoice_number: string;
  user_name: string | null;
  user_phone: string | null;
  station_name: string;
  station_city: string | null;
  locker_number: string;
  status: BookingStatus;
  scheduled_start: string;
  scheduled_end: string;
  duration_minutes: number;
  /** The price before any discount. */
  amount_paise: number;
  discount_paise: number;
  wallet_amount_paise: number;
  final_amount_paise: number;
  cancellation_reason: string | null;
  cancelled_by: string | null;
  created_at: string;
  updated_at: string;
  /** True for bookings in the demo environment. The server sets it. */
  is_demo?: boolean | null;
}

// How the price was worked out when the booking was made. Every field is optional because the shape
// is only known from the bookings seen so far.
export interface PriceBreakdown {
  locker_size?: string;
  coupon_code?: string;
  coupon_discount_paise?: number;
  base_amount_paise?: number;
  price_per_hour_paise?: number;
  subtotal_paise?: number;
  total_paise?: number;
}

// The booking detail adds the columns the list leaves out.
export interface BookingDetail extends Booking {
  user_id: string;
  station_id: string;
  locker_id: string;
  row_position: number | null;
  column_position: number | null;
  price_per_hour_paise: number | null;
  price_breakdown: PriceBreakdown | null;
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

// One Razorpay payment made for a booking (its booking payment or an overtime payment).
// A booking paid entirely from the wallet has none.
export interface BookingPayment {
  id: string;
  payment_type: 'booking' | 'overtime';
  status: string;
  amount_paise: number;
  payment_method: string | null;
  razorpay_payment_id: string | null;
  captured_at: string | null;
  created_at: string;
}

export interface BookingWithEvents {
  booking: BookingDetail;
  events: BookingEvent[];
  lifecycleTrace: LifecycleTraceEntry[];
  /** Absent when the backend is older than the payments field. */
  payments?: BookingPayment[];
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

// Why a booking was left with its door open after checkout. The backend
// decides the money: user_intentional charges the extra time, every other
// reason waives it.
export type DoorOpenResolutionReason =
  | 'user_intentional'
  | 'door_jam'
  | 'sensor_issue'
  | 'hardware_problem'
  | 'other';

export interface ResolveDoorOpenPayload {
  reason: DoorOpenResolutionReason;
  note?: string;
}

export interface ResolveDoorOpenResult {
  booking_id: string;
  reason: DoorOpenResolutionReason;
  charged: boolean;
  extra_minutes: number;
  amount_paise: number;
  charge_skipped_reason: string | null;
}

export interface ForceUnlockPayload {
  reason: string;
  admin_note: string;
}

export interface ReassignLockerPayload {
  new_locker_id: string;
  reason: string;
}
