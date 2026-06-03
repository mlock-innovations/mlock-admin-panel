'use client';

import PageHeader from '@/components/layout/PageHeader';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorBanner from '@/components/shared/ErrorBanner';
import EmptyState from '@/components/shared/EmptyState';
import StatusBadge from '@/components/shared/StatusBadge';
import { useAdminFetch } from '@/hooks/useAdminFetch';
import { Card, CardContent } from '@/components/ui/card';
import { Bell } from 'lucide-react';

interface Notification {
  id: string;
  user_id: string;
  user_name: string;
  channel: string;
  title: string;
  body: string;
  status: string;
  read_at: string | null;
  sent_at: string | null;
  created_at: string;
}

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit', month: 'short',
    hour: '2-digit', minute: '2-digit', hour12: true,
  });
}

const STATUS_MAP: Record<string, 'active' | 'completed' | 'pending' | 'cancelled'> = {
  sent: 'completed',
  delivered: 'completed',
  pending: 'pending',
  failed: 'cancelled',
};

export default function NotificationsPage() {
  const { data: notifications, loading, error } =
    useAdminFetch<Notification[]>('/api/admin/notifications');

  return (
    <div style={{ padding: '32px', maxWidth: '1200px' }}>
      <PageHeader
        title="Notifications"
        description="All notifications sent to users"
      />
      {error && <ErrorBanner message={error} />}
      {loading && <LoadingSpinner />}
      {!loading && notifications && (
        <Card style={{ background: '#161616', border: '1px solid #222' }}>
          <CardContent style={{ padding: '0' }}>
            {notifications.length === 0 ? (
              <EmptyState
                title="No notifications sent yet"
                description="Push, SMS, and email notifications will appear here"
                icon={<Bell size={28} />}
              />
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #222' }}>
                    {['User', 'Channel', 'Title', 'Body', 'Sent', 'Status'].map((h) => (
                      <th key={h} style={{
                        padding: '10px 12px', textAlign: 'left',
                        color: '#666', fontWeight: '500', whiteSpace: 'nowrap',
                      }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {notifications.map((n) => (
                    <tr key={n.id} style={{ borderBottom: '1px solid #1a1a1a' }}>
                      <td style={{ padding: '12px', color: '#fff', fontWeight: '500' }}>{n.user_name}</td>
                      <td style={{ padding: '12px' }}>
                        <span style={{
                          fontSize: '11px', fontWeight: '500', textTransform: 'uppercase',
                          letterSpacing: '0.5px', color: '#0071e3',
                        }}>{n.channel}</span>
                      </td>
                      <td style={{ padding: '12px', color: '#aaa' }}>{n.title}</td>
                      <td style={{ padding: '12px', color: '#666', fontSize: '12px', maxWidth: '240px' }}>
                        {n.body}
                      </td>
                      <td style={{ padding: '12px', color: '#555', whiteSpace: 'nowrap', fontSize: '12px' }}>
                        {formatDate(n.sent_at)}
                      </td>
                      <td style={{ padding: '12px' }}>
                        <StatusBadge status={STATUS_MAP[n.status] ?? 'inactive'} label={n.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
