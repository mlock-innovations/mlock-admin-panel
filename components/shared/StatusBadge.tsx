import { COLORS } from '@/utils/constants';

export type StatusVariant =
  | 'active' | 'inactive' | 'pending' | 'completed'
  | 'cancelled' | 'healthy' | 'warning' | 'critical'
  | 'open' | 'resolved' | 'online' | 'offline';

interface VariantStyle {
  background: string;
  color: string;
  border: string;
}

const SUCCESS: VariantStyle = { background: COLORS.successBg, color: COLORS.success, border: COLORS.successBorder };
const INFO: VariantStyle = { background: COLORS.infoBg, color: COLORS.accent, border: COLORS.infoBorder };
const WARNING: VariantStyle = { background: COLORS.warningBg, color: COLORS.warning, border: COLORS.warningBorder };
const NEUTRAL: VariantStyle = { background: COLORS.cardHover, color: COLORS.textMuted, border: COLORS.borderStrong };
const DANGER: VariantStyle = { background: COLORS.dangerBg, color: COLORS.dangerText, border: COLORS.dangerBorder };

const VARIANT_STYLES: Record<StatusVariant, VariantStyle> = {
  active: SUCCESS,
  healthy: SUCCESS,
  online: SUCCESS,
  open: SUCCESS,
  completed: INFO,
  resolved: INFO,
  pending: WARNING,
  warning: WARNING,
  inactive: NEUTRAL,
  offline: NEUTRAL,
  cancelled: DANGER,
  critical: DANGER,
};

interface StatusBadgeProps {
  status: StatusVariant;
  label?: string;
}

export default function StatusBadge({ status, label }: StatusBadgeProps) {
  const style = VARIANT_STYLES[status] ?? VARIANT_STYLES.inactive;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center',
      padding: '2px 8px', borderRadius: '4px', fontSize: '12px', fontWeight: '500',
      background: style.background, color: style.color,
      border: `1px solid ${style.border}`,
    }}>
      {label ?? status}
    </span>
  );
}
