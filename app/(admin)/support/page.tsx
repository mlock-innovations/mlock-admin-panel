'use client';

import PageHeader from '@/components/layout/PageHeader';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorBanner from '@/components/shared/ErrorBanner';
import EmptyState from '@/components/shared/EmptyState';
import StatusBadge from '@/components/shared/StatusBadge';
import { useAdminFetch } from '@/hooks/useAdminFetch';
import { Card, CardContent } from '@/components/ui/card';
import { HeadphonesIcon } from 'lucide-react';

interface SupportTicket {
  id: string;
  user_id: string;
  booking_id: string | null;
  status: string;
  priority: string;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit', month: 'short',
    hour: '2-digit', minute: '2-digit', hour12: true,
  });
}

const STATUS_MAP: Record<string, 'active' | 'completed' | 'pending' | 'cancelled'> = {
  open: 'active',
  in_progress: 'pending',
  resolved: 'completed',
  closed: 'inactive' as 'cancelled',
};

const PRIORITY_MAP: Record<string, 'critical' | 'warning' | 'active' | 'inactive'> = {
  critical: 'critical',
  high: 'critical',
  normal: 'active',
  low: 'inactive',
};

export default function SupportPage() {
  const { data: tickets, loading, error } =
    useAdminFetch<SupportTicket[]>('/api/admin/support');

  return (
    <div style={{ padding: '32px', maxWidth: '1200px' }}>
      <PageHeader
        title="Support"
        description="Customer support ticket queue"
      />
      {error && <ErrorBanner message={error} />}
      {loading && <LoadingSpinner />}
      {!loading && tickets && (
        <Card style={{ background: '#161616', border: '1px solid #222' }}>
          <CardContent style={{ padding: '0' }}>
            {tickets.length === 0 ? (
              <EmptyState
                title="No support tickets"
                description="Customer support tickets will appear here"
                icon={<HeadphonesIcon size={28} />}
              />
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #222' }}>
                    {['Ticket ID', 'User ID', 'Booking', 'Priority', 'Status', 'Created', 'Updated'].map((h) => (
                      <th key={h} style={{
                        padding: '10px 12px', textAlign: 'left',
                        color: '#666', fontWeight: '500', whiteSpace: 'nowrap',
                      }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tickets.map((t) => (
                    <tr key={t.id} style={{ borderBottom: '1px solid #1a1a1a' }}>
                      <td style={{ padding: '12px', color: '#aaa', fontFamily: 'monospace', fontSize: '11px' }}>
                        {t.id.slice(0, 8)}...
                      </td>
                      <td style={{ padding: '12px', color: '#aaa', fontFamily: 'monospace', fontSize: '11px' }}>
                        {t.user_id.slice(0, 8)}...
                      </td>
                      <td style={{ padding: '12px', color: '#666', fontSize: '11px' }}>
                        {t.booking_id ? `${t.booking_id.slice(0, 8)}...` : '—'}
                      </td>
                      <td style={{ padding: '12px' }}>
                        <StatusBadge status={PRIORITY_MAP[t.priority] ?? 'inactive'} label={t.priority} />
                      </td>
                      <td style={{ padding: '12px' }}>
                        <StatusBadge status={STATUS_MAP[t.status] ?? 'inactive'} label={t.status} />
                      </td>
                      <td style={{ padding: '12px', color: '#555', fontSize: '12px', whiteSpace: 'nowrap' }}>
                        {formatDate(t.created_at)}
                      </td>
                      <td style={{ padding: '12px', color: '#555', fontSize: '12px', whiteSpace: 'nowrap' }}>
                        {formatDate(t.updated_at)}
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
