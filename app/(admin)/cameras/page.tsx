'use client';

import { useState } from 'react';
import PageHeader from '@/components/layout/PageHeader';
import EmptyState from '@/components/shared/EmptyState';
import { useAdminFetch } from '@/hooks/useAdminFetch';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Camera } from 'lucide-react';

interface Station {
  id: string;
  name: string;
  city: string;
  status: string;
}

export default function CamerasPage() {
  const { data: stations, loading } = useAdminFetch<Station[]>('/api/admin/stations');
  const [selectedStation, setSelectedStation] = useState<string>('');

  return (
    <div style={{ padding: '32px', maxWidth: '1200px' }}>
      <PageHeader
        title="Cameras"
        description="Live camera feeds from locker stations via HLS"
      />

      {/* Station selector */}
      {!loading && stations && stations.length > 0 && (
        <div style={{ marginBottom: '24px' }}>
          <select
            value={selectedStation}
            onChange={(e) => setSelectedStation(e.target.value)}
            style={{
              background: '#161616', border: '1px solid #333',
              color: '#ffffff', padding: '8px 12px', borderRadius: '6px',
              fontSize: '13px', cursor: 'pointer', minWidth: '240px',
            }}
          >
            <option value="">Select a station</option>
            {stations.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
      )}

      {selectedStation ? (
        <Card style={{ background: '#161616', border: '1px solid #222' }}>
          <CardHeader>
            <CardTitle style={{ fontSize: '15px', fontWeight: '600', color: '#ffffff' }}>
              Camera Feeds
            </CardTitle>
          </CardHeader>
          <CardContent>
            <EmptyState
              title="No cameras online"
              description="Camera feeds will appear here once the edge agent at this station is connected and streaming via HLS. The Raspberry Pi must be online and the camera service must be running."
              icon={<Camera size={32} />}
            />
          </CardContent>
        </Card>
      ) : (
        <Card style={{ background: '#161616', border: '1px solid #222' }}>
          <CardContent>
            <EmptyState
              title="Select a station to view cameras"
              description="Choose a station from the dropdown above to see its live camera feeds"
              icon={<Camera size={32} />}
            />
          </CardContent>
        </Card>
      )}

      {/* Implementation note */}
      <div style={{
        marginTop: '24px', padding: '16px', borderRadius: '8px',
        background: '#0a1a2a', border: '1px solid #0a2a4a',
        fontSize: '13px', color: '#555', lineHeight: '1.6',
      }}>
        <div style={{ color: '#0071e3', fontWeight: '500', marginBottom: '6px' }}>
          Implementation note
        </div>
        Camera feeds will stream via HLS.js once the Raspberry Pi edge agent is deployed.
        Each station's edge agent exposes HLS stream URLs that this page fetches and plays
        using the HLS.js library already installed in this project.
      </div>
    </div>
  );
}
