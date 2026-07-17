'use client';

import { useState } from 'react';
import { useStations } from '../hooks/useStations';
import { StationDetailPanel } from './StationDetailPanel';
import { AddStationPanel } from './AddStationPanel';
import { StationHeartbeat } from './StationHeartbeat';
import StatusBadge from '@/components/shared/StatusBadge';
import { Card, CardContent } from '@/components/ui/card';
import PageHeader from '@/components/layout/PageHeader';
import { COLORS } from '@/utils/constants';

export function StationsView() {
  const { stations, loading, error, refresh } = useStations();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  return (
    <div style={{ padding: '32px', maxWidth: '1200px' }}>
      <PageHeader
        title="Stations"
        description={stations.length > 0 ? `${stations.length} station${stations.length !== 1 ? 's' : ''}` : 'All MLock locker stations'}
        actions={
          <button onClick={() => setIsAdding(true)}
            style={{ padding: '8px 16px', borderRadius: '6px', fontSize: '13px', background: '#0071e3', border: 'none', color: '#fff', cursor: 'pointer', fontWeight: 600 }}>
            Add Station
          </button>
        }
      />

      {error && <div style={{ background: COLORS.dangerBg, border: `1px solid ${COLORS.dangerBorder}`, color: COLORS.dangerText, borderRadius: '8px', padding: '12px 16px', fontSize: '13px', marginBottom: '16px' }}>{error}</div>}

      <Card style={{ background: COLORS.card, border: `1px solid ${COLORS.border}` }}>
        <CardContent style={{ padding: '0' }}>
          {loading ? (
            <div style={{ padding: '48px', textAlign: 'center', color: '#444', fontSize: '13px' }}>Loading stations…</div>
          ) : stations.length === 0 ? (
            <div style={{ padding: '48px', textAlign: 'center', color: COLORS.textFaint, fontSize: '13px' }}>No stations found.</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr style={{ borderBottom: `1px solid ${COLORS.border}` }}>
                    {['Station', 'City', 'Status', 'Lockers', 'Occupancy', 'Last Heartbeat'].map((h) => (
                      <th key={h} style={{ padding: '10px 16px', textAlign: 'left', color: COLORS.textFaint, fontWeight: '500', whiteSpace: 'nowrap', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {stations.map((s) => {
                    const isSelected = s.id === selectedId;
                    const occupancyPct = s.total_lockers > 0 ? Math.round((s.occupied_lockers / s.total_lockers) * 100) : 0;
                    return (
                      <tr key={s.id} onClick={() => setSelectedId(s.id === selectedId ? null : s.id)}
                        style={{ borderBottom: '1px solid #1a1a1a', cursor: 'pointer', background: isSelected ? '#1e1e1e' : 'transparent', transition: 'background 0.1s' }}
                        onMouseEnter={(e) => { if (!isSelected) (e.currentTarget as HTMLTableRowElement).style.background = COLORS.card; }}
                        onMouseLeave={(e) => { if (!isSelected) (e.currentTarget as HTMLTableRowElement).style.background = 'transparent'; }}
                      >
                        <td style={{ padding: '12px 16px' }}>
                          <div style={{ color: COLORS.text, fontWeight: '500' }}>{s.name}</div>
                          <div style={{ fontSize: '11px', color: COLORS.textFaint, marginTop: '2px' }}>{s.area}</div>
                        </td>
                        <td style={{ padding: '12px 16px', color: '#aaa' }}>{s.city}</td>
                        <td style={{ padding: '12px 16px' }}>
                          <StatusBadge status={s.status === 'active' ? 'active' : s.status === 'maintenance' ? 'warning' : 'inactive'} label={s.status} />
                        </td>
                        <td style={{ padding: '12px 16px' }}>
                          <div style={{ fontSize: '13px', color: '#aaa' }}>{s.total_lockers} total</div>
                          <div style={{ fontSize: '11px', color: COLORS.textFaint, marginTop: '2px' }}>{s.available_lockers} available · {s.maintenance_lockers} maintenance</div>
                        </td>
                        <td style={{ padding: '12px 16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <div style={{ width: '60px', height: '4px', background: '#222', borderRadius: '2px', overflow: 'hidden' }}>
                              <div style={{ width: `${occupancyPct}%`, height: '100%', background: occupancyPct > 80 ? '#ff6b6b' : occupancyPct > 50 ? '#ff9f0a' : '#30d158', borderRadius: '2px' }} />
                            </div>
                            <span style={{ fontSize: '12px', color: '#aaa' }}>{occupancyPct}%</span>
                          </div>
                        </td>
                        <td style={{ padding: '12px 16px' }}>
                          <StationHeartbeat lastHeartbeatAt={s.last_heartbeat_at} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {selectedId && (
        <StationDetailPanel stationId={selectedId} onClose={() => setSelectedId(null)} onStatusChanged={refresh} />
      )}

      {isAdding && (
        <AddStationPanel onClose={() => setIsAdding(false)} onCreated={refresh} />
      )}
    </div>
  );
}
