'use client';

import PageHeader from '@/components/layout/PageHeader';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorBanner from '@/components/shared/ErrorBanner';
import LockersGrid from '@/components/lockers/LockersGrid';
import { useAdminFetch } from '@/hooks/useAdminFetch';
import { Card, CardContent } from '@/components/ui/card';

interface Station {
  id: string;
  name: string;
}

interface StationDetail {
  station: Station;
  lockers: {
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
  }[];
}

export default function LockersPage() {
  const { data: stations, loading: loadingStations, error: stationsError } =
    useAdminFetch<Station[]>('/api/admin/stations');

  const firstStationId = stations?.[0]?.id;

  const { data: detail, loading: loadingDetail, error: detailError } =
    useAdminFetch<StationDetail>(
      firstStationId ? `/api/admin/stations/${firstStationId}` : ''
    );

  const loading = loadingStations || loadingDetail;
  const error = stationsError || detailError;

  return (
    <div style={{ padding: '32px', maxWidth: '1200px' }}>
      <PageHeader
        title="Lockers"
        description="All lockers across all stations"
      />
      {error && <ErrorBanner message={error} />}
      {loading && <LoadingSpinner />}
      {!loading && detail && (
        <Card style={{ background: '#161616', border: '1px solid #222' }}>
          <CardContent style={{ padding: '24px' }}>
            <LockersGrid
              lockers={detail.lockers}
              stationName={detail.station.name}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
