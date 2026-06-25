// ─── Constants ────────────────────────────────────────────────────────────────
// All magic numbers, status maps, and repeated values live here.
// Never hardcode these values in components or pages — import from here.

// ── Pagination ────────────────────────────────────────────────────────────────

// Default number of rows per page across all data tables
export const DEFAULT_PAGE_SIZE = 20;

// ── Wallet ────────────────────────────────────────────────────────────────────

// RBI guideline: closed PPI wallet cannot exceed ₹2,000
export const MAX_WALLET_PAISE = 200_000;

// Minimum wallet top-up amount
export const MIN_TOPUP_PAISE = 5_000;

// Alert threshold: users with active bookings below this balance get flagged
export const LOW_BALANCE_ALERT_THRESHOLD_PAISE = 5_000;

// ── Booking Status ────────────────────────────────────────────────────────────

// All valid booking statuses as a const array (use for dropdowns)
export const BOOKING_STATUSES = [
  'pending',
  'confirmed',
  'active',
  'completed',
  'cancelled',
] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];

// Bookings in these statuses can still be cancelled by an admin
export const CANCELLABLE_BOOKING_STATUSES: BookingStatus[] = [
  'pending',
  'confirmed',
  'active',
];

// Maps a booking status string to the VisualStatus type used by StatusBadge
export const BOOKING_STATUS_VISUAL: Record<string, 'active' | 'completed' | 'cancelled' | 'pending' | 'inactive'> = {
  confirmed: 'active',
  active:    'active',
  completed: 'completed',
  cancelled: 'cancelled',
  pending:   'pending',
};

// ── Station Status ────────────────────────────────────────────────────────────

export const STATION_STATUSES = [
  'active',
  'inactive',
  'maintenance',
  'decommissioned',
] as const;

export type StationStatus = (typeof STATION_STATUSES)[number];

// ── Locker Status ─────────────────────────────────────────────────────────────

export const LOCKER_STATUSES = [
  'available',
  'occupied',
  'maintenance',
  'disabled',
] as const;

export type LockerStatus = (typeof LOCKER_STATUSES)[number];

// ── Payment Status ────────────────────────────────────────────────────────────

export const PAYMENT_STATUSES = [
  'created',
  'captured',
  'failed',
  'refunded',
  'partially_refunded',
] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

// ── Refund Status ─────────────────────────────────────────────────────────────

export const REFUND_STATUSES = [
  'pending',
  'processing',
  'completed',
  'failed',
] as const;

export type RefundStatus = (typeof REFUND_STATUSES)[number];

// ── Support Ticket ────────────────────────────────────────────────────────────

export const SUPPORT_STATUSES = [
  'open',
  'in_progress',
  'resolved',
  'closed',
] as const;

export const SUPPORT_PRIORITIES = [
  'low',
  'normal',
  'high',
  'critical',
] as const;

// ── Emergency ─────────────────────────────────────────────────────────────────

// How many seconds the kill switch button must be held before firing
export const KILL_SWITCH_HOLD_SECONDS = 3;

// ── Hardware ──────────────────────────────────────────────────────────────────

// A station heartbeat older than this many minutes is considered stale
export const HEARTBEAT_STALE_MINUTES = 5;

// ── Auto-refresh intervals (milliseconds) ────────────────────────────────────

export const REFRESH_INTERVAL_DASHBOARD = 30_000;   // 30 seconds
export const REFRESH_INTERVAL_HARDWARE  = 10_000;   // 10 seconds
export const REFRESH_INTERVAL_EMERGENCY = 10_000;   // 10 seconds

// ── Colors ────────────────────────────────────────────────────────────────────
// Design tokens for the dark admin panel theme.
// Use these instead of hardcoding hex values in components.

export const COLORS = {
  bg:          '#0a0a0a',
  card:        '#161616',
  cardHover:   '#1a1a1a',
  border:      '#222',
  borderLight: '#2a2a2a',
  text:        '#ffffff',
  textMuted:   '#888888',
  textFaint:   '#555555',
  accent:      '#0071e3',
  success:     '#30d158',
  warning:     '#ff9f0a',
  danger:      '#ff453a',
  dangerBg:    '#2a0a0a',
  dangerBorder:'#5a1a1a',
  dangerText:  '#ff6b6b',
  purple:      '#bf5af2',
} as const;
