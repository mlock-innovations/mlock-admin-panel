'use client';

import { COLORS } from '@/utils/constants';
import type { Locker } from '../types/locker.types';

const STATUS_COLORS: Record<string, { bg: string; border: string; text: string; accent: string }> = {
  available:   { bg: '#0a1a0a', border: '#1a3a1a', text: '#30d158', accent: '#30d158' },
  occupied:    { bg: '#0a1a2a', border: '#0a2a4a', text: '#0071e3', accent: '#0071e3' },
  maintenance: { bg: '#2a1a0a', border: '#4a2a0a', text: '#ff9f0a', accent: '#ff9f0a' },
  reserved:    { bg: '#1a0a2a', border: '#3a1a4a', text: '#bf5af2', accent: '#bf5af2' },
  offline:     { bg: '#1a1a1a', border: '#333',    text: '#666',    accent: '#666'    },
};

interface LockerCardProps {
  locker: Locker;
  isSelected: boolean;
  onClick: () => void;
}

export function LockerCard({ locker, isSelected, onClick }: LockerCardProps) {
  const colors = STATUS_COLORS[locker.status] ?? STATUS_COLORS.offline;
  return (
    <div
      onClick={onClick}
      style={{
        background: isSelected ? colors.bg : '#1a1a1a',
        borderLeft: `1px solid ${isSelected ? colors.border : '#2a2a2a'}`,
        borderRight: `1px solid ${isSelected ? colors.border : '#2a2a2a'}`,
        borderBottom: `1px solid ${isSelected ? colors.border : '#2a2a2a'}`,
        borderTop: `3px solid ${colors.accent}`,
        borderRadius: '8px',
        padding: '14px',
        cursor: 'pointer',
        transition: 'all 0.15s',
      }}
      onMouseEnter={(e) => {
        if (!isSelected) {
          const el = e.currentTarget as HTMLDivElement;
          el.style.borderLeft = `1px solid ${colors.border}`;
          el.style.borderRight = `1px solid ${colors.border}`;
          el.style.borderBottom = `1px solid ${colors.border}`;
        }
      }}
      onMouseLeave={(e) => {
        if (!isSelected) {
          const el = e.currentTarget as HTMLDivElement;
          el.style.borderLeft = '1px solid #2a2a2a';
          el.style.borderRight = '1px solid #2a2a2a';
          el.style.borderBottom = '1px solid #2a2a2a';
        }
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
        <span style={{ fontSize: '16px', fontWeight: '700', color: colors.text }}>{locker.locker_number}</span>
        <span style={{ fontSize: '10px', color: COLORS.textFaint }}>{locker.size_name ?? locker.size}</span>
      </div>
      <div style={{ fontSize: '11px', color: colors.text, marginBottom: '6px' }}>{locker.status}</div>
      {locker.physical_position && <div style={{ fontSize: '10px', color: '#444' }}>{locker.physical_position}</div>}
      <div style={{ fontSize: '10px', color: locker.door_status === 'closed' ? '#30d158' : '#ff6b6b', marginTop: '4px' }}>
        door: {locker.door_status ?? '—'}
      </div>
    </div>
  );
}

export { STATUS_COLORS };
