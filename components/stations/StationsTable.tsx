'use client';

import StatusBadge from '@/components/shared/StatusBadge';

interface Station {
  id: string;
  name: string;
  city: string;
  state: string;
  status: string;
  address_line1: string;
  area: string;
  total_lockers: number;
  available_lockers: number;
  occupied_lockers: number;
  maintenance_lockers: number;
  last_heartbeat_at: string | null;
  created_at: string;
}

interface StationsTableProps {
  stations: Station[];
}

function heartbeatStatus(last: string | null): { label: string; variant: 'healthy' | 'warning' | 'critical' } {
  if (!last) return { label: 'Never', variant: 'critical' };
  const mins = Math.floor((Date.now() - new Date(last).getTime()) / 60000);
  if (mins < 5) return { label: `${mins}m ago`, variant: 'healthy' };
  if (mins < 30) return { label: `${mins}m ago`, variant: 'warning' };
  return { label: `${mins}m ago`, variant: 'critical' };
}

export default function StationsTable({ stations }: StationsTableProps) {
  if (stations.length === 0) {
    return <div style={{ color: '#555', fontSize: '14px', padding: '32px 0' }}>No stations found.</div>;
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid #222' }}>
            {['Station', 'City', 'Status', 'Lockers', 'Occupancy', 'Last Heartbeat'].map((h) => (
              <th key={h} style={{
                padding: '10px 12px', textAlign: 'left',
                color: '#666', fontWeight: '500', whiteSpace: 'nowrap',
              }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {stations.map((s) => {
            const hb = heartbeatStatus(s.last_heartbeat_at);
            const occupancyPct = s.total_lockers > 0
              ? Math.round((s.occupied_lockers / s.total_lockers) * 100)
              : 0;
            return (
              <tr key={s.id} style={{ borderBottom: '1px solid #1a1a1a' }}>
                <td style={{ padding: '12px', color: '#ffffff', fontWeight: '500' }}>
                  <div>{s.name}</div>
                  <div style={{ fontSize: '11px', color: '#555', marginTop: '2px' }}>{s.area}</div>
                </td>
                <td style={{ padding: '12px', color: '#aaa' }}>{s.city}</td>
                <td style={{ padding: '12px' }}>
                  <StatusBadge
                    status={s.status as 'active' | 'inactive'}
                    label={s.status}
                  />
                </td>
                <td style={{ padding: '12px', color: '#aaa' }}>
                  <div>{s.total_lockers} total</div>
                  <div style={{ fontSize: '11px', color: '#555', marginTop: '2px' }}>
                    {s.available_lockers} available · {s.maintenance_lockers} maintenance
                  </div>
                </td>
                <td style={{ padding: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{
                      width: '80px', height: '4px', borderRadius: '2px',
                      background: '#222', overflow: 'hidden',
                    }}>
                      <div style={{
                        width: `${occupancyPct}%`, height: '100%',
                        background: occupancyPct > 80 ? '#ff9f0a' : '#0071e3',
                        borderRadius: '2px',
                      }} />
                    </div>
                    <span style={{ color: '#aaa', fontSize: '12px' }}>{occupancyPct}%</span>
                  </div>
                </td>
                <td style={{ padding: '12px' }}>
                  <StatusBadge status={hb.variant} label={hb.label} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
