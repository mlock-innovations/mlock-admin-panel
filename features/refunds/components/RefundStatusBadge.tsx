'use client';

import { COLORS } from '@/utils/constants';

const BADGE_STYLES = {
  pending:   { bg: '#141000', color: COLORS.warning,     border: '#3a2800' },
  processed: { bg: '#0a1a0a', color: COLORS.success,     border: '#1a4a1a' },
  failed:    { bg: COLORS.dangerBg, color: COLORS.dangerText, border: COLORS.dangerBorder },
};

export function RefundStatusBadge({ status }: { status: string }) {
  const style = BADGE_STYLES[status as keyof typeof BADGE_STYLES] ?? BADGE_STYLES.pending;
  return (
    <span style={{
      display: 'inline-block', padding: '3px 10px', borderRadius: '20px',
      fontSize: '11px', fontWeight: '600', letterSpacing: '0.03em',
      textTransform: 'capitalize',
      background: style.bg, color: style.color, border: `1px solid ${style.border}`,
    }}>
      {status}
    </span>
  );
}
