'use client';

import PageHeader from '@/components/layout/PageHeader';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorBanner from '@/components/shared/ErrorBanner';
import PaymentsTable from '@/components/payments/PaymentsTable';
import { useAdminFetch } from '@/hooks/useAdminFetch';
import { Card, CardContent } from '@/components/ui/card';

interface Payment {
  id: string;
  booking_id: string;
  amount_paise: number;
  status: string;
  payment_method: string;
  gateway_order_id: string | null;
  gateway_payment_id: string | null;
  created_at: string;
}

export default function PaymentsPage() {
  const { data: payments, loading, error } = useAdminFetch<Payment[]>('/api/admin/payments');

  return (
    <div style={{ padding: '32px', maxWidth: '1200px' }}>
      <PageHeader
        title="Payments"
        description="All Razorpay payment transactions"
      />
      {error && <ErrorBanner message={error} />}
      {loading && <LoadingSpinner />}
      {!loading && payments && (
        <Card style={{ background: '#161616', border: '1px solid #222' }}>
          <CardContent style={{ padding: '0' }}>
            <PaymentsTable payments={payments} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
