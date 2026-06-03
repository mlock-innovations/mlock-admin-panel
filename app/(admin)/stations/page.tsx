'use client';

import PageHeader from '@/components/layout/PageHeader';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorBanner from '@/components/shared/ErrorBanner';
import StationsTable from '@/components/stations/StationsTable';
import { useAdminFetch } from '@/hooks/useAdminFetch';
import { Card, CardContent } from '@/components/ui/card';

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

export default function StationsPage() {
  const { data: stations, loading, error } = useAdminFetch<Station[]>('/api/admin/stations');

  return (
    <div style={{ padding: '32px', maxWidth: '1200px' }}>
      <PageHeader
        title="Stations"
        description="All MLock locker stations and their current status"
      />
      {error && <ErrorBanner message={error} />}
      {loading && <LoadingSpinner />}
      {!loading && stations && (
        <Card style={{ background: '#161616', border: '1px solid #222' }}>
          <CardContent style={{ padding: '0' }}>
            <StationsTable stations={stations} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
