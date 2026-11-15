'use client';

import { useCameras } from '../hooks/useCameras';
import PageHeader from '@/components/layout/PageHeader';
import EmptyState from '@/components/shared/EmptyState';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Camera } from 'lucide-react';
import { COLORS } from '@/utils/constants';

export function CamerasView() {
  const { stations, loading, selectedStation, setSelectedStation } = useCameras();

  return (
    <div style={{ padding: '32px', maxWidth: '1200px' }}>
      <PageHeader title="Cameras" description="Live camera feeds from locker stations via HLS" />

      {!loading && stations.length > 0 && (
        <div style={{ marginBottom: '24px' }}>
          <select value={selectedStation} onChange={(e) => setSelectedStation(e.target.value)}
            style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, color: COLORS.text, padding: '8px 12px', borderRadius: '6px', fontSize: '13px', cursor: 'pointer', minWidth: '240px' }}>
            <option value="">Select a station</option>
            {stations.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
      )}

      {selectedStation ? (
        <Card style={{ background: COLORS.card, border: `1px solid ${COLORS.border}` }}>
          <CardHeader>
            <CardTitle style={{ fontSize: '15px', fontWeight: '600', color: COLORS.text }}>Camera Feeds</CardTitle>
          </CardHeader>
          <CardContent>
            <EmptyState title="No cameras online" description="Camera feeds will appear here once the edge agent at this station is connected and streaming via HLS." icon={<Camera size={32} />} />
          </CardContent>
        </Card>
      ) : (
        <Card style={{ background: COLORS.card, border: `1px solid ${COLORS.border}` }}>
          <CardContent>
            <EmptyState title="Select a station to view cameras" description="Choose a station from the dropdown above to see its live camera feeds" icon={<Camera size={32} />} />
          </CardContent>
        </Card>
      )}

      <div style={{ marginTop: '24px', padding: '16px', borderRadius: '8px', background: '#0a1a2a', border: `1px solid #0a2a4a`, fontSize: '13px', color: COLORS.textFaint, lineHeight: '1.6' }}>
        <div style={{ color: COLORS.accent, fontWeight: '500', marginBottom: '6px' }}>Implementation note</div>
        Camera feeds will stream via HLS.js once the Raspberry Pi edge agent is deployed. Each station&apos;s edge agent exposes HLS stream URLs that this page fetches and plays using the HLS.js library already installed in this project.
      </div>
    </div>
  );
}
