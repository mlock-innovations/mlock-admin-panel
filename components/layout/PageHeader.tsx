import { ReactNode } from 'react';
import { COLORS } from '@/utils/constants';

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
}

export default function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div style={{
      display: 'flex', alignItems: 'flex-start',
      justifyContent: 'space-between', marginBottom: '32px',
    }}>
      <div>
        <h1 style={{ fontSize: '24px', fontWeight: '600', color: COLORS.text, margin: 0 }}>
          {title}
        </h1>
        {description && (
          <p style={{ color: COLORS.textSubtle, fontSize: '13px', marginTop: '4px', margin: '4px 0 0' }}>
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {actions}
        </div>
      )}
    </div>
  );
}
