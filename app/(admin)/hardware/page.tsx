'use client';

import PageHeader from '@/components/layout/PageHeader';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorBanner from '@/components/shared/ErrorBanner';
import HardwareView from '@/components/hardware/HardwareView';
import { useAdminFetch } from '@/hooks/useAdminFetch';

interface HardwareData {
  alerts: {
    id: string;
    alert_type: string;
    severity: string;
    message: string;
    is_acknowledged: boolean;
    acknowledged_at: string | null;
    resolved_at: string | null;
    created_at: string;
    station_name: string;
    station_city: string;
    locker_number: string | null;
  }[];
  commands: {
    id: string;
    command_type: string;
    status: string;
    initiated_by: string;
    retry_count: number;
    failure_reason: string | null;
    sent_at: string | null;
    acknowledged_at: string | null;
    executed_at: string | null;
    created_at: string;
    station_name: string;
    locker_number: string;
  }[];
}

export default function HardwarePage() {
  const { data, loading, error } = useAdminFetch<HardwareData>(
    '/api/admin/hardware',
    { refreshInterval: 30000 }
  );

  return (
    <div style={{ padding: '32px', maxWidth: '1200px' }}>
      <PageHeader
        title="Hardware"
        description="Hardware alerts and remote command history — auto-refreshes every 30 seconds"
      />
      {error && <ErrorBanner message={error} />}
      {loading && <LoadingSpinner />}
      {!loading && data && (
        <HardwareView alerts={data.alerts} commands={data.commands} />
      )}
    </div>
  );
}
