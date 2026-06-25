'use client';

import { useState } from 'react';
import { useLockers } from '../hooks/useLockers';
import { LockerCard } from './LockerCard';
import { LockerDetailPanel } from './LockerDetailPanel';
import { Card, CardContent } from '@/components/ui/card';
import PageHeader from '@/components/layout/PageHeader';
import { COLORS } from '@/utils/constants';

export function LockersView() {
  const { stations, selectedStationId, statusFilter, filteredLockers, statusCounts, loadingStations, loadingLockers, error, setSelectedStationId, setStatusFilter, refresh } = useLockers();
  const [selectedLockerId, setSelectedLockerId] = useState<string | null>(null);

  const stationName = stations.find((s) => s.id === selectedStationId)?.name ?? '';

  return (
    <div style={{ padding: '32px', maxWidth: '1200px' }}>
      <PageHeader title="Lockers" description={stationName ? `Lockers at ${stationName}` : 'All lockers across all stations'} />

      <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-end', marginBottom: '20px', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label style={{ fontSize: '11px', color: COLORS.textFaint, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Station</label>
          <select value={selectedStationId} onChange={(e) => setSelectedStationId(e.target.value)}
            style={{ background: COLORS.card, border: `1px solid ${COLORS.borderLight}`, borderRadius: '6px', color: COLORS.text, fontSize: '13px', padding: '7px 10px', outline: 'none', cursor: 'pointer' }}>
            {loadingStations ? <option>Loading…</option> : stations.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label style={{ fontSize: '11px', color: COLORS.textFaint, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Status</label>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
            style={{ background: COLORS.card, border: `1px solid ${COLORS.borderLight}`, borderRadius: '6px', color: statusFilter ? COLORS.text : COLORS.textFaint, fontSize: '13px', padding: '7px 10px', outline: 'none', cursor: 'pointer' }}>
            <option value="">All statuses</option>
            {Object.entries(statusCounts).map(([status, count]) => (
              <option key={status} value={status}>{status} ({count})</option>
            ))}
          </select>
        </div>
      </div>

      {error && <div style={{ background: COLORS.dangerBg, border: `1px solid ${COLORS.dangerBorder}`, color: COLORS.dangerText, borderRadius: '8px', padding: '12px 16px', fontSize: '13px', marginBottom: '16px' }}>{error}</div>}

      <Card style={{ background: COLORS.card, border: `1px solid ${COLORS.border}` }}>
        <CardContent style={{ padding: '24px' }}>
          {loadingLockers ? (
            <div style={{ padding: '48px', textAlign: 'center', color: '#444', fontSize: '13px' }}>Loading lockers…</div>
          ) : filteredLockers.length === 0 ? (
            <div style={{ padding: '48px', textAlign: 'center', color: COLORS.textFaint, fontSize: '13px' }}>No lockers found.</div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '10px' }}>
              {filteredLockers.map((l) => (
                <LockerCard key={l.id} locker={l} isSelected={l.id === selectedLockerId}
                  onClick={() => setSelectedLockerId(l.id === selectedLockerId ? null : l.id)} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {selectedLockerId && (
        <LockerDetailPanel lockerId={selectedLockerId} onClose={() => setSelectedLockerId(null)}
          onStatusChanged={() => { refresh(); }} />
      )}
    </div>
  );
}
