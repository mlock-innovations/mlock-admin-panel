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
  'expired',
  'disputed',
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
  expired:   'inactive',
  disputed:  'pending',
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
  'authorized',
  'captured',
  'failed',
  'refunded',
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

// Colours come from styles/theme.css (the single theme file).
// Each value is a CSS variable, so light/dark switching and palette changes
// happen in that one file. Do not put hex colours here.
export const COLORS = {
  bg: 'var(--c-bg)',
  bgSunken: 'var(--c-bg-sunken)',
  surface: 'var(--c-surface)',
  card: 'var(--c-card)',
  cardHover: 'var(--c-hover)',
  divider: 'var(--c-divider)',
  borderFaint: 'var(--c-border-faint)',
  border: 'var(--c-border)',
  borderLight: 'var(--c-border-light)',
  borderStrong: 'var(--c-border-strong)',
  text: 'var(--c-text)',
  textSoft: 'var(--c-text-soft)',
  textDim: 'var(--c-text-dim)',
  textMuted: 'var(--c-text-muted)',
  textSubtle: 'var(--c-text-subtle)',
  textFaint: 'var(--c-text-faint)',
  textGhost: 'var(--c-text-ghost)',
  textDisabled: 'var(--c-text-disabled)',
  accent: 'var(--c-accent)',
  onAccent: 'var(--c-on-accent)',
  success: 'var(--c-success)',
  warning: 'var(--c-warning)',
  danger: 'var(--c-danger)',
  dangerText: 'var(--c-danger-text)',
  purple: 'var(--c-purple)',
  dangerBg: 'var(--c-danger-bg)',
  dangerBorder: 'var(--c-danger-border)',
  successBg: 'var(--c-success-bg)',
  successBorder: 'var(--c-success-border)',
  infoBg: 'var(--c-info-bg)',
  infoBorder: 'var(--c-info-border)',
  warningBg: 'var(--c-warning-bg)',
  warningBorder: 'var(--c-warning-border)',
  viz1: 'var(--c-viz-1)',
  viz2: 'var(--c-viz-2)',
  viz3: 'var(--c-viz-3)',
  viz4: 'var(--c-viz-4)',
  viz5: 'var(--c-viz-5)',
  viz6: 'var(--c-viz-6)',
} as const;
