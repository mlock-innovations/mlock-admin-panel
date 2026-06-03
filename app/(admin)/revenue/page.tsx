'use client';

import PageHeader from '@/components/layout/PageHeader';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorBanner from '@/components/shared/ErrorBanner';
import RevenueCharts from '@/components/revenue/RevenueCharts';
import { useAdminFetch } from '@/hooks/useAdminFetch';

interface RevenueData {
  buckets: {
    bucket: string;
    total_bookings: number;
    total_revenue_paise: number;
    completed_bookings: number;
    cancelled_bookings: number;
  }[];
  summary: {
    total_revenue_paise: number;
    total_bookings: number;
    from: string;
    to: string;
    interval: string;
  };
}

export default function RevenuePage() {
  const { data, loading, error } = useAdminFetch<RevenueData>('/api/admin/revenue');

  return (
    <div style={{ padding: '32px', maxWidth: '1200px' }}>
      <PageHeader
        title="Revenue"
        description="Revenue and booking trends over the last 30 days"
      />
      {error && <ErrorBanner message={error} />}
      {loading && <LoadingSpinner />}
      {!loading && data && (
        <RevenueCharts buckets={data.buckets} summary={data.summary} />
      )}
    </div>
  );
}
