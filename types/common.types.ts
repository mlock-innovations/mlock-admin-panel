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
