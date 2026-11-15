// ─── Common Types ─────────────────────────────────────────────────────────────
// Shared TypeScript interfaces used across all features.
// These are the shapes that the backend API consistently returns.

// Every paginated list response from the admin API follows this shape
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  limit: number;
  offset: number;
}

// Every single-item response from the admin API follows this shape
export interface ApiResponse<T> {
  data: T;
}

// Standard error response
export interface ApiError {
  error: string;
  code?: string;
}

// Reusable filter state for any page with date range + status filtering
export interface DateRangeFilter {
  fromDate: string;
  toDate: string;
}

export interface PaginationState {
  page: number;
  limit: number;
}

// Admin roles used for permission checks throughout the panel
export type AdminRole =
  | 'superadmin'
  | 'operations_manager'
  | 'customer_support'
  | 'finance'
  | 'marketing'
  | 'station_partner';

// Generic status types reused across features
export type ActiveInactiveStatus = 'active' | 'inactive';

export type VisualStatus = 'active' | 'completed' | 'cancelled' | 'pending' | 'inactive';

// A single step in the booking/payment/wallet/refund lifecycle trace log,
// as returned by the backend's lifecycle_trace_log table. Rendered by
// LifecycleTracePanel as a collapsible list on the booking, payment, and
// wallet detail views.
export interface BookingTimeBucket {
  day_of_week: number;  // 0 = Sunday .. 6 = Saturday, Asia/Kolkata local time
  hour_of_day: number;  // 0-23, Asia/Kolkata local time
  booking_count: number;
}

export interface LifecycleTraceEntry {
  time: string;
  category: 'booking' | 'payment' | 'wallet' | 'refund';
  event_type: string;
  level: 'info' | 'warn' | 'error';
  booking_id?: string | null;
  payment_id?: string | null;
  refund_id?: string | null;
  user_id?: string | null;
  locker_id?: string | null;
  station_id?: string | null;
  message: string | null;
  details: Record<string, unknown> | null;
  error_message: string | null;
}
