import { COLORS } from '@/utils/constants';

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
}

export default function EmptyState({ title, description, icon }: EmptyStateProps) {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center', padding: '64px 32px', textAlign: 'center',
    }}>
      {icon && (
        <div style={{ color: COLORS.textDisabled, marginBottom: '16px' }}>{icon}</div>
      )}
      <div style={{ fontSize: '15px', fontWeight: '500', color: COLORS.textSubtle, marginBottom: '6px' }}>
        {title}
      </div>
      {description && (
        <div style={{ fontSize: '13px', color: COLORS.textGhost }}>{description}</div>
      )}
    </div>
  );
}
