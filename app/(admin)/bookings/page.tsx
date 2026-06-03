'use client';

import PageHeader from '@/components/layout/PageHeader';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorBanner from '@/components/shared/ErrorBanner';
import BookingsTable from '@/components/bookings/BookingsTable';
import { useAdminFetch } from '@/hooks/useAdminFetch';
import { Card, CardContent } from '@/components/ui/card';

interface Booking {
  id: string;
  invoice_number: string;
  status: string;
  scheduled_start: string;
  scheduled_end: string;
  duration_minutes: number;
  final_amount_paise: number;
  user_name: string;
  user_phone: string;
  station_name: string;
  locker_number: string;
  cancellation_reason: string | null;
  cancelled_by: string | null;
}

export default function BookingsPage() {
  const { data: bookings, loading, error } = useAdminFetch<Booking[]>('/api/admin/bookings');

  return (
    <div style={{ padding: '32px', maxWidth: '1300px' }}>
      <PageHeader
        title="Bookings"
        description="All bookings across all stations"
      />
      {error && <ErrorBanner message={error} />}
      {loading && <LoadingSpinner />}
      {!loading && bookings && (
        <Card style={{ background: '#161616', border: '1px solid #222' }}>
          <CardContent style={{ padding: '0' }}>
            <BookingsTable bookings={bookings} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
