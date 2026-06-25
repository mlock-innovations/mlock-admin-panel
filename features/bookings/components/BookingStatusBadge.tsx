// ─── BookingStatusBadge ───────────────────────────────────────────────────────
// Displays a booking status as a colored pill badge.
// Used in BookingsTable rows and BookingDetailPanel header.

'use client';

import { BOOKING_STATUS_VISUAL, COLORS } from '@/utils/constants';

interface BookingStatusBadgeProps {
  status: string;
}

const BADGE_STYLES: Record<string, { bg: string; color: string; border: string }> = {
  active:    { bg: '#0a2a0a', color: COLORS.success,     border: '#1a4a1a' },
  completed: { bg: '#0a1a2a', color: '#5ac8fa',          border: '#1a3a4a' },
  cancelled: { bg: COLORS.dangerBg, color: COLORS.dangerText, border: COLORS.dangerBorder },
  pending:   { bg: '#2a1a00', color: COLORS.warning,     border: '#4a3a00' },
  inactive:  { bg: '#1a1a1a', color: COLORS.textMuted,   border: COLORS.border },
};

export function BookingStatusBadge({ status }: BookingStatusBadgeProps) {
  const visual = BOOKING_STATUS_VISUAL[status] ?? 'inactive';
  const style = BADGE_STYLES[visual] ?? BADGE_STYLES.inactive;

  return (
    <span style={{
      display: 'inline-block',
      padding: '3px 10px',
      borderRadius: '20px',
      fontSize: '11px',
      fontWeight: '600',
      letterSpacing: '0.03em',
      textTransform: 'capitalize',
      background: style.bg,
      color: style.color,
      border: `1px solid ${style.border}`,
    }}>
      {status}
    </span>
  );
}
