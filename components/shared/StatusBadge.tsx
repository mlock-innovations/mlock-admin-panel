type StatusVariant =
  | 'active' | 'inactive' | 'pending' | 'completed'
  | 'cancelled' | 'healthy' | 'warning' | 'critical'
  | 'open' | 'resolved' | 'online' | 'offline';

const VARIANT_STYLES: Record<StatusVariant, { background: string; color: string; border: string }> = {
  active:    { background: '#0a2a0a', color: '#30d158', border: '#1a4a1a' },
  healthy:   { background: '#0a2a0a', color: '#30d158', border: '#1a4a1a' },
  online:    { background: '#0a2a0a', color: '#30d158', border: '#1a4a1a' },
  open:      { background: '#0a2a0a', color: '#30d158', border: '#1a4a1a' },
  completed: { background: '#0a1a2a', color: '#0071e3', border: '#0a2a4a' },
  pending:   { background: '#2a1a0a', color: '#ff9f0a', border: '#4a2a0a' },
  warning:   { background: '#2a1a0a', color: '#ff9f0a', border: '#4a2a0a' },
  inactive:  { background: '#1a1a1a', color: '#888',    border: '#333'    },
  offline:   { background: '#1a1a1a', color: '#888',    border: '#333'    },
  cancelled: { background: '#2a0a0a', color: '#ff6b6b', border: '#5a1a1a' },
  critical:  { background: '#2a0a0a', color: '#ff6b6b', border: '#5a1a1a' },
  resolved:  { background: '#0a1a2a', color: '#0071e3', border: '#0a2a4a' },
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
