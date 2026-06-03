'use client';

import PageHeader from '@/components/layout/PageHeader';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorBanner from '@/components/shared/ErrorBanner';
import EmptyState from '@/components/shared/EmptyState';
import StatusBadge from '@/components/shared/StatusBadge';
import { useAdminFetch } from '@/hooks/useAdminFetch';
import { Card, CardContent } from '@/components/ui/card';
import { Tag } from 'lucide-react';

interface Coupon {
  id: string;
  code: string;
  discount_type: string;
  discount_value: number;
  max_uses: number | null;
  used_count: number;
  valid_from: string;
  valid_until: string | null;
  is_active: boolean;
  created_at: string;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
  });
}

export default function CouponsPage() {
  const { data: coupons, loading, error } = useAdminFetch<Coupon[]>('/api/admin/coupons');

  return (
    <div style={{ padding: '32px', maxWidth: '1200px' }}>
      <PageHeader
        title="Coupons"
        description="Discount codes and promotional offers"
      />
      {error && <ErrorBanner message={error} />}
      {loading && <LoadingSpinner />}
      {!loading && coupons && (
        <Card style={{ background: '#161616', border: '1px solid #222' }}>
          <CardContent style={{ padding: coupons.length === 0 ? '0' : '0' }}>
            {coupons.length === 0 ? (
              <EmptyState
                title="No coupons created yet"
                description="Discount codes will appear here once created"
                icon={<Tag size={28} />}
              />
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #222' }}>
                    {['Code', 'Discount', 'Uses', 'Valid From', 'Valid Until', 'Status'].map((h) => (
                      <th key={h} style={{
                        padding: '10px 12px', textAlign: 'left',
                        color: '#666', fontWeight: '500', whiteSpace: 'nowrap',
                      }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {coupons.map((c) => (
                    <tr key={c.id} style={{ borderBottom: '1px solid #1a1a1a' }}>
                      <td style={{ padding: '12px', color: '#ffffff', fontFamily: 'monospace', fontWeight: '600' }}>
                        {c.code}
                      </td>
                      <td style={{ padding: '12px', color: '#aaa' }}>
                        {c.discount_type === 'percentage'
                          ? `${c.discount_value}%`
                          : `₹${c.discount_value / 100}`}
                      </td>
                      <td style={{ padding: '12px', color: '#aaa' }}>
                        {c.used_count}{c.max_uses ? ` / ${c.max_uses}` : ''}
                      </td>
                      <td style={{ padding: '12px', color: '#aaa', whiteSpace: 'nowrap' }}>
                        {formatDate(c.valid_from)}
                      </td>
                      <td style={{ padding: '12px', color: '#aaa', whiteSpace: 'nowrap' }}>
                        {c.valid_until ? formatDate(c.valid_until) : '—'}
                      </td>
                      <td style={{ padding: '12px' }}>
                        <StatusBadge
                          status={c.is_active ? 'active' : 'inactive'}
                          label={c.is_active ? 'active' : 'inactive'}
                        />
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
