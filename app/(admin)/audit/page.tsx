'use client';

import PageHeader from '@/components/layout/PageHeader';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorBanner from '@/components/shared/ErrorBanner';
import EmptyState from '@/components/shared/EmptyState';
import { useAdminFetch } from '@/hooks/useAdminFetch';
import { Card, CardContent } from '@/components/ui/card';
import { ScrollText } from 'lucide-react';

interface AuditEntry {
  id: string;
  admin_user_id: string;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  before_state: Record<string, unknown> | null;
  after_state: Record<string, unknown> | null;
  ip_address: string | null;
  created_at: string;
  admin_name?: string;
  admin_email?: string;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true,
  });
}

export default function AuditPage() {
  const { data: entries, loading, error } = useAdminFetch<AuditEntry[]>('/api/admin/audit');

  return (
    <div style={{ padding: '32px', maxWidth: '1300px' }}>
      <PageHeader
        title="Audit Log"
        description="Every significant admin action recorded"
      />
      {error && <ErrorBanner message={error} />}
      {loading && <LoadingSpinner />}
      {!loading && entries && (
        <Card style={{ background: '#161616', border: '1px solid #222' }}>
          <CardContent style={{ padding: '0' }}>
            {entries.length === 0 ? (
              <EmptyState
                title="No audit entries yet"
                description="Admin actions will be recorded here automatically"
                icon={<ScrollText size={28} />}
              />
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #222' }}>
                    {['Time', 'Admin', 'Action', 'Entity', 'Entity ID', 'IP', 'Changes'].map((h) => (
                      <th key={h} style={{
                        padding: '10px 12px', textAlign: 'left',
                        color: '#666', fontWeight: '500', whiteSpace: 'nowrap',
                      }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {entries.map((e) => (
                    <tr key={e.id} style={{ borderBottom: '1px solid #1a1a1a' }}>
                      <td style={{ padding: '12px', color: '#555', fontSize: '12px', whiteSpace: 'nowrap' }}>
                        {formatDate(e.created_at)}
                      </td>
                      <td style={{ padding: '12px', color: '#aaa', fontSize: '12px' }}>
                        {e.admin_name ?? e.admin_user_id.slice(0, 8) + '...'}
                      </td>
                      <td style={{ padding: '12px' }}>
                        <span style={{
                          fontFamily: 'monospace', fontSize: '11px',
                          color: '#ff9f0a', fontWeight: '500',
                        }}>{e.action}</span>
                      </td>
                      <td style={{ padding: '12px', color: '#666', fontSize: '12px' }}>
                        {e.entity_type ?? '—'}
                      </td>
                      <td style={{ padding: '12px', color: '#555', fontFamily: 'monospace', fontSize: '11px' }}>
                        {e.entity_id ? `${e.entity_id.slice(0, 8)}...` : '—'}
                      </td>
                      <td style={{ padding: '12px', color: '#555', fontSize: '12px' }}>
                        {e.ip_address ?? '—'}
                      </td>
                      <td style={{ padding: '12px', fontSize: '11px', color: '#555', maxWidth: '200px' }}>
                        {e.after_state
                          ? JSON.stringify(e.after_state).slice(0, 60) + '...'
                          : '—'}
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
