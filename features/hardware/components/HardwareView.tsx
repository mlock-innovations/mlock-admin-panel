'use client';

import { useHardware } from '../hooks/useHardware';
import PageHeader from '@/components/layout/PageHeader';
import ErrorBanner from '@/components/shared/ErrorBanner';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import HardwareViewComponent from '@/components/hardware/HardwareView';

export function HardwareView() {
  const { data, loading, error } = useHardware();

  return (
    <div style={{ padding: '32px', maxWidth: '1200px' }}>
      <PageHeader
        title="Hardware"
        description="Hardware alerts and remote command history — auto-refreshes every 30 seconds"
      />
      {error && <ErrorBanner message={error} />}
      {loading && <LoadingSpinner />}
      {!loading && data && (
        <HardwareViewComponent alerts={data.alerts} commands={data.commands} />
      )}
    </div>
  );
}
