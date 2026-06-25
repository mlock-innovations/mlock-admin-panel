'use client';

import { COLORS } from '@/utils/constants';

interface PermissionGridProps {
  permissions: Record<string, string[] | boolean>;
}

export function PermissionGrid({ permissions }: PermissionGridProps) {
  if ((permissions as Record<string, unknown>)['all'] === true) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: COLORS.success }} />
        <span style={{ fontSize: '13px', color: COLORS.success, fontWeight: '500' }}>Full access — all permissions</span>
      </div>
    );
  }
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
      {Object.entries(permissions).map(([resource, actions]) => (
        <div key={resource} style={{ background: '#0d0d0d', border: '1px solid #1e1e1e', borderRadius: '6px', padding: '8px 12px' }}>
          <div style={{ fontSize: '11px', color: COLORS.textFaint, fontWeight: '500', marginBottom: '5px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{resource.replace('_', ' ')}</div>
          <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
            {(actions as string[]).map((action) => (
              <span key={action} style={{ fontSize: '10px', color: COLORS.accent, background: '#071420', border: '1px solid #0a2a4a', borderRadius: '3px', padding: '2px 6px', fontWeight: '500' }}>{action}</span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
