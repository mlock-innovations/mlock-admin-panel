'use client';

import PageHeader from '@/components/layout/PageHeader';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorBanner from '@/components/shared/ErrorBanner';
import UsersTable from '@/components/users/UsersTable';
import { useAdminFetch } from '@/hooks/useAdminFetch';
import { Card, CardContent } from '@/components/ui/card';

interface User {
  id: string;
  full_name: string;
  phone_number: string;
  email: string | null;
  is_active: boolean;
  is_phone_verified: boolean;
  preferred_language: string;
  created_at: string;
  total_bookings: number;
  wallet_balance_paise: number;
}

export default function UsersPage() {
  const { data: users, loading, error } = useAdminFetch<User[]>('/api/admin/users');

  return (
    <div style={{ padding: '32px', maxWidth: '1200px' }}>
      <PageHeader
        title="Users"
        description="All registered MLock users"
      />
      {error && <ErrorBanner message={error} />}
      {loading && <LoadingSpinner />}
      {!loading && users && (
        <Card style={{ background: '#161616', border: '1px solid #222' }}>
          <CardContent style={{ padding: '0' }}>
            <UsersTable users={users} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
