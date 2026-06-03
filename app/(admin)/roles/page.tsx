'use client';

import PageHeader from '@/components/layout/PageHeader';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorBanner from '@/components/shared/ErrorBanner';
import { useAdminFetch } from '@/hooks/useAdminFetch';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface Role {
  id: string;
  name: string;
  description: string;
  permissions: Record<string, string[] | boolean>;
  is_system: boolean;
  created_at: string;
}

export default function RolesPage() {
  const { data: roles, loading, error } = useAdminFetch<Role[]>('/api/admin/roles');

  return (
    <div style={{ padding: '32px', maxWidth: '1000px' }}>
      <PageHeader
        title="Roles"
        description="Admin roles and their permission scopes"
      />
      {error && <ErrorBanner message={error} />}
      {loading && <LoadingSpinner />}
      {!loading && roles && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {roles.map((role) => (
            <Card key={role.id} style={{ background: '#161616', border: '1px solid #222' }}>
              <CardHeader style={{ paddingBottom: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <CardTitle style={{ fontSize: '15px', fontWeight: '600', color: '#ffffff' }}>
                    {role.name}
                  </CardTitle>
                  {role.is_system && (
                    <span style={{
                      fontSize: '10px', fontWeight: '500', textTransform: 'uppercase',
                      letterSpacing: '0.5px', color: '#0071e3',
                      background: '#0a1a2a', border: '1px solid #0a2a4a',
                      borderRadius: '4px', padding: '2px 6px',
                    }}>system</span>
                  )}
                </div>
                {role.description && (
                  <div style={{ fontSize: '12px', color: '#666', marginTop: '2px' }}>{role.description}</div>
                )}
              </CardHeader>
              <CardContent>
                <div style={{ fontSize: '12px', color: '#666', marginBottom: '10px', fontWeight: '500' }}>
                  PERMISSIONS
                </div>
                {(role.permissions as Record<string, unknown>)['all'] === true ? (
                  <span style={{
                    fontSize: '12px', color: '#30d158',
                    background: '#0a2a0a', border: '1px solid #1a4a1a',
                    borderRadius: '4px', padding: '3px 10px',
                  }}>
                    Full access — all permissions
                  </span>
                ) : (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {Object.entries(role.permissions).map(([resource, actions]) => (
                      <div key={resource} style={{
                        background: '#1a1a1a', border: '1px solid #2a2a2a',
                        borderRadius: '6px', padding: '6px 10px',
                      }}>
                        <div style={{ fontSize: '11px', color: '#888', fontWeight: '500', marginBottom: '4px' }}>
                          {resource}
                        </div>
                        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                          {(actions as string[]).map((action) => (
                            <span key={action} style={{
                              fontSize: '10px', color: '#0071e3',
                              background: '#0a1a2a', border: '1px solid #0a2a4a',
                              borderRadius: '3px', padding: '1px 6px',
                            }}>{action}</span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
