'use client';

import StatusBadge from '@/components/shared/StatusBadge';

interface Locker {
  id: string;
  locker_number: string;
  physical_position: string;
  status: string;
  door_status: string;
  size_name: string;
  size: string;
  width_cm: number;
  height_cm: number;
  depth_cm: number;
  last_ping_at: string | null;
}

interface LockersGridProps {
  lockers: Locker[];
  stationName: string;
}

const SIZE_COLORS: Record<string, string> = {
  small: '#0071e3',
  medium: '#bf5af2',
  large: '#ff9f0a',
};

const STATUS_MAP: Record<string, 'active' | 'inactive' | 'warning' | 'critical'> = {
  available: 'active',
  occupied: 'warning',
  reserved: 'warning',
  maintenance: 'critical',
  offline: 'critical',
};

export default function LockersGrid({ lockers, stationName }: LockersGridProps) {
  if (lockers.length === 0) {
    return <div style={{ color: '#555', fontSize: '14px', padding: '32px 0' }}>No lockers found.</div>;
  }

  return (
    <div>
      <div style={{ fontSize: '13px', color: '#666', marginBottom: '16px' }}>
        {stationName} — {lockers.length} lockers
      </div>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
        gap: '12px',
      }}>
        {lockers.map((l) => (
          <div key={l.id} style={{
            background: '#1a1a1a', border: '1px solid #222',
            borderRadius: '8px', padding: '14px',
            borderTop: `3px solid ${SIZE_COLORS[l.size] ?? '#333'}`,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ fontSize: '16px', fontWeight: '700', color: '#ffffff' }}>
                {l.locker_number}
              </span>
              <span style={{ fontSize: '11px', color: '#555' }}>{l.size_name}</span>
            </div>
            <div style={{ marginBottom: '8px' }}>
              <StatusBadge
                status={STATUS_MAP[l.status] ?? 'inactive'}
                label={l.status}
              />
            </div>
            <div style={{ fontSize: '11px', color: '#555' }}>
              {l.width_cm}×{l.height_cm}×{l.depth_cm} cm
            </div>
            <div style={{ fontSize: '11px', color: '#555', marginTop: '2px' }}>
              Door: {l.door_status}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
