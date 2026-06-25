'use client';

import { useState } from 'react';
import { useStationDetail } from '../hooks/useStationDetail';
import { StationHeartbeat, getHeartbeatLabel } from './StationHeartbeat';
import { LockerDetailPanel } from '@/features/lockers/components/LockerDetailPanel';
import StatusBadge from '@/components/shared/StatusBadge';
import { formatDate } from '@/utils/formatters';
import { COLORS, STATION_STATUSES } from '@/utils/constants';

const LOCKER_STATUS_COLORS: Record<string, { bg: string; border: string; text: string }> = {
  available:   { bg: '#0a1a0a', border: '#1a3a1a', text: '#30d158' },
  occupied:    { bg: '#0a1a2a', border: '#0a2a4a', text: '#0071e3' },
  maintenance: { bg: '#2a1a0a', border: '#4a2a0a', text: '#ff9f0a' },
  reserved:    { bg: '#1a0a2a', border: '#3a1a4a', text: '#bf5af2' },
};

interface StationDetailPanelProps {
  stationId: string;
  onClose: () => void;
  onStatusChanged: () => void;
}

export function StationDetailPanel({ stationId, onClose, onStatusChanged }: StationDetailPanelProps) {
  const { detail, loading, error, statusLoading, statusError, changeStatus, refresh } = useStationDetail(stationId);
  const [selectedLockerId, setSelectedLockerId] = useState<string | null>(null);

  async function handleStatusChange(newStatus: string) {
    const success = await changeStatus(newStatus);
    if (success) onStatusChanged();
  }

  const hb = getHeartbeatLabel(detail?.station.last_heartbeat_at ?? null);

  return (
    <>
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 40, backdropFilter: 'blur(2px)' }} />
      <div style={{
        position: 'fixed', top: 0, right: 0, bottom: 0, width: '540px',
        background: '#111', borderLeft: `1px solid ${COLORS.border}`,
        zIndex: 50, overflowY: 'auto', display: 'flex', flexDirection: 'column',
      }}>
        {/* Header */}
        <div style={{ padding: '20px 24px', borderBottom: '1px solid #1a1a1a', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, background: '#111', zIndex: 1 }}>
          <div>
            <div style={{ fontSize: '13px', color: COLORS.textFaint, marginBottom: '4px' }}>Station Detail</div>
            <div style={{ fontSize: '15px', fontWeight: '600', color: COLORS.text }}>{detail?.station.name ?? '—'}</div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: `1px solid ${COLORS.border}`, color: COLORS.textMuted, borderRadius: '6px', padding: '6px 12px', cursor: 'pointer', fontSize: '13px' }}>Close</button>
        </div>

        <div style={{ padding: '24px', flex: 1 }}>
          {loading && <div style={{ color: COLORS.textFaint, fontSize: '13px', paddingTop: '32px', textAlign: 'center' }}>Loading…</div>}
          {error && <div style={{ background: COLORS.dangerBg, border: `1px solid ${COLORS.dangerBorder}`, color: COLORS.dangerText, borderRadius: '8px', padding: '12px 16px', fontSize: '13px' }}>{error}</div>}

          {detail && (
            <>
              {/* Status + heartbeat */}
              <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: '8px', padding: '16px', marginBottom: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <StatusBadge status={detail.station.status === 'active' ? 'active' : detail.station.status === 'maintenance' ? 'warning' : 'inactive'} label={detail.station.status} />
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '11px', color: COLORS.textFaint }}>Last Heartbeat</div>
                  <div style={{ fontSize: '13px', color: hb.color, marginTop: '2px', fontWeight: '500' }}>{hb.text}</div>
                </div>
              </div>

              {/* Info rows */}
              {([
                ['City', `${detail.station.city}, ${detail.station.state}`],
                ['Area', detail.station.area],
                ['Address', detail.station.address_line1],
                ['Landmark', detail.station.landmark ?? '—'],
                ['MQTT Client', detail.station.mqtt_client_id ?? '—'],
                ['Added', formatDate(detail.station.created_at)],
              ] as [string, string][]).map(([label, value]) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '8px 0', borderBottom: '1px solid #1a1a1a' }}>
                  <span style={{ fontSize: '12px', color: COLORS.textFaint, flexShrink: 0 }}>{label}</span>
                  <span style={{ fontSize: '13px', color: '#ccc', textAlign: 'right', maxWidth: '320px' }}>{value}</span>
                </div>
              ))}

              {/* Locker counts */}
              <div style={{ marginTop: '20px' }}>
                <div style={{ fontSize: '11px', color: COLORS.textFaint, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '10px' }}>Locker Summary</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '8px' }}>
                  {[
                    ['Total',       detail.station.total_lockers,       '#aaa'],
                    ['Available',   detail.station.available_lockers,   '#30d158'],
                    ['Occupied',    detail.station.occupied_lockers,    '#0071e3'],
                    ['Maintenance', detail.station.maintenance_lockers, '#ff9f0a'],
                  ].map(([label, count, color]) => (
                    <div key={label as string} style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: '6px', padding: '10px', textAlign: 'center' }}>
                      <div style={{ fontSize: '18px', fontWeight: '600', color: color as string }}>{count as number}</div>
                      <div style={{ fontSize: '11px', color: COLORS.textFaint, marginTop: '2px' }}>{label as string}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Lockers grid — click to open detail */}
              {detail.lockers.length > 0 && (
                <div style={{ marginTop: '20px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                    <div style={{ fontSize: '11px', color: COLORS.textFaint, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Lockers
                    </div>
                    <div style={{ fontSize: '11px', color: COLORS.textFaint }}>
                      Click a locker to inspect
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                    {detail.lockers.map((l) => {
                      const colors = LOCKER_STATUS_COLORS[l.status] ?? LOCKER_STATUS_COLORS.maintenance;
                      const isSelected = l.id === selectedLockerId;
                      return (
                        <div
                          key={l.id}
                          onClick={() => setSelectedLockerId(l.id === selectedLockerId ? null : l.id)}
                          style={{
                            background: isSelected ? colors.bg : COLORS.card,
                            border: `1px solid ${isSelected ? colors.border : COLORS.borderLight}`,
                            borderRadius: '6px', padding: '10px',
                            cursor: 'pointer', transition: 'all 0.15s',
                          }}
                          onMouseEnter={(e) => {
                            if (!isSelected) (e.currentTarget as HTMLDivElement).style.borderColor = colors.border;
                          }}
                          onMouseLeave={(e) => {
                            if (!isSelected) (e.currentTarget as HTMLDivElement).style.borderColor = COLORS.borderLight;
                          }}
                        >
                          <div style={{ fontSize: '13px', fontWeight: '600', color: colors.text }}>{l.locker_number}</div>
                          <div style={{ fontSize: '11px', color: COLORS.textFaint, marginTop: '2px' }}>{l.size_name ?? l.size ?? '—'}</div>
                          <div style={{ fontSize: '11px', color: '#444', marginTop: '2px' }}>{l.status}</div>
                          {l.physical_position && (
                            <div style={{ fontSize: '10px', color: '#333', marginTop: '2px' }}>{l.physical_position}</div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Status change */}
              <div style={{ marginTop: '28px', paddingTop: '20px', borderTop: '1px solid #1a1a1a' }}>
                <div style={{ fontSize: '12px', color: COLORS.textFaint, marginBottom: '10px' }}>Change Station Status</div>
                {statusError && <div style={{ fontSize: '12px', color: COLORS.dangerText, marginBottom: '8px' }}>{statusError}</div>}
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {STATION_STATUSES.filter((s) => s !== detail.station.status).map((s) => (
                    <button key={s} onClick={() => void handleStatusChange(s)} disabled={statusLoading}
                      style={{ padding: '7px 14px', borderRadius: '6px', fontSize: '12px', background: '#1a1a1a', border: `1px solid ${COLORS.border}`, color: statusLoading ? '#444' : '#aaa', cursor: statusLoading ? 'not-allowed' : 'pointer', textTransform: 'capitalize' }}>
                      {statusLoading ? '…' : `Set ${s}`}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Locker detail panel — opens on top of station panel at z-index 60 */}
      {selectedLockerId && (
        <LockerDetailPanel
          lockerId={selectedLockerId}
          onClose={() => setSelectedLockerId(null)}
          onStatusChanged={() => {
            setSelectedLockerId(null);
            refresh();
          }}
        />
      )}
    </>
  );
}
