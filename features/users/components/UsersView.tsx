'use client';

import { useState } from 'react';
import { useUsers } from '../hooks/useUsers';
import { UserDetailPanel } from './UserDetailPanel';
import StatusBadge from '@/components/shared/StatusBadge';
import { Card, CardContent } from '@/components/ui/card';
import PageHeader from '@/components/layout/PageHeader';
import { formatDate, formatRupees } from '@/utils/formatters';
import { COLORS } from '@/utils/constants';
import type { UserFilters } from '../types/user.types';

export function UsersView() {
  const { users, total, loading, error, filters, pagination, refresh } = useUsers();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  return (
    <div style={{ padding: '32px', maxWidth: '1200px' }}>
      <PageHeader title="Users" description={total > 0 ? `${total} registered user${total !== 1 ? 's' : ''}` : 'All registered MLock users'} />

      <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-end', marginBottom: '20px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: 1, maxWidth: '400px' }}>
          <label style={{ fontSize: '11px', color: COLORS.textFaint, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Search</label>
          <input type="text" placeholder="Name, phone, or email…" value={filters.pending.search}
            onChange={(e) => filters.setPending('search' as keyof UserFilters, e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') filters.apply(); }}
            style={{ background: COLORS.card, border: `1px solid ${COLORS.borderLight}`, borderRadius: '6px', color: COLORS.text, fontSize: '13px', padding: '7px 10px', outline: 'none' }} />
        </div>
        <button onClick={filters.apply} style={{ background: COLORS.accent, border: 'none', borderRadius: '6px', color: COLORS.text, fontSize: '13px', padding: '8px 16px', cursor: 'pointer', fontWeight: '500' }}>Search</button>
        {filters.hasActive && (
          <button onClick={filters.clear} style={{ background: 'none', border: `1px solid ${COLORS.border}`, borderRadius: '6px', color: COLORS.textMuted, fontSize: '13px', padding: '8px 12px', cursor: 'pointer' }}>Clear</button>
        )}
      </div>

      {error && <div style={{ background: COLORS.dangerBg, border: `1px solid ${COLORS.dangerBorder}`, color: COLORS.dangerText, borderRadius: '8px', padding: '12px 16px', fontSize: '13px', marginBottom: '16px' }}>{error}</div>}

      <Card style={{ background: COLORS.card, border: `1px solid ${COLORS.border}` }}>
        <CardContent style={{ padding: '0' }}>
          {loading ? (
            <div style={{ padding: '48px', textAlign: 'center', color: '#444', fontSize: '13px' }}>Loading users…</div>
          ) : users.length === 0 ? (
            <div style={{ padding: '48px', textAlign: 'center', color: COLORS.textFaint, fontSize: '13px' }}>No users found.</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr style={{ borderBottom: `1px solid ${COLORS.border}` }}>
                    {['User', 'Phone', 'Wallet Balance', 'Bookings', 'Joined', 'Status'].map((h) => (
                      <th key={h} style={{ padding: '10px 16px', textAlign: 'left', color: COLORS.textFaint, fontWeight: '500', whiteSpace: 'nowrap', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => {
                    const isSelected = u.id === selectedId;
                    return (
                      <tr key={u.id} onClick={() => setSelectedId(u.id === selectedId ? null : u.id)}
                        style={{ borderBottom: '1px solid #1a1a1a', cursor: 'pointer', background: isSelected ? '#1e1e1e' : 'transparent', transition: 'background 0.1s' }}
                        onMouseEnter={(e) => { if (!isSelected) (e.currentTarget as HTMLTableRowElement).style.background = COLORS.card; }}
                        onMouseLeave={(e) => { if (!isSelected) (e.currentTarget as HTMLTableRowElement).style.background = 'transparent'; }}>
                        <td style={{ padding: '12px 16px' }}>
                          <div style={{ color: COLORS.text, fontWeight: '500' }}>{u.full_name}</div>
                          {u.email && <div style={{ fontSize: '11px', color: COLORS.textFaint, marginTop: '2px' }}>{u.email}</div>}
                        </td>
                        <td style={{ padding: '12px 16px', color: '#aaa', fontFamily: 'monospace' }}>
                          {u.phone_number}{u.is_phone_verified && <span style={{ fontSize: '10px', color: COLORS.success, marginLeft: '6px' }}>✓</span>}
                        </td>
                        <td style={{ padding: '12px 16px', color: '#aaa' }}>{formatRupees(u.wallet_balance_paise)}</td>
                        <td style={{ padding: '12px 16px', color: '#aaa' }}>{u.total_bookings}</td>
                        <td style={{ padding: '12px 16px', color: '#aaa', whiteSpace: 'nowrap' }}>{formatDate(u.created_at)}</td>
                        <td style={{ padding: '12px 16px' }}>
                          <StatusBadge status={u.is_active ? 'active' : 'inactive'} label={u.is_active ? 'active' : 'suspended'} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {total > pagination.pageSize && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '16px', padding: '0 4px' }}>
          <div style={{ fontSize: '12px', color: COLORS.textFaint }}>{pagination.from}–{pagination.to} of {total} users</div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button onClick={pagination.goPrev} disabled={!pagination.canPrev} style={{ background: COLORS.card, border: `1px solid ${COLORS.borderLight}`, borderRadius: '6px', color: pagination.canPrev ? '#aaa' : COLORS.border, fontSize: '13px', padding: '6px 14px', cursor: pagination.canPrev ? 'pointer' : 'not-allowed' }}>← Prev</button>
            <span style={{ fontSize: '12px', color: COLORS.textFaint, padding: '6px 4px', lineHeight: '1.8' }}>{pagination.page + 1} / {pagination.totalPages}</span>
            <button onClick={pagination.goNext} disabled={!pagination.canNext} style={{ background: COLORS.card, border: `1px solid ${COLORS.borderLight}`, borderRadius: '6px', color: pagination.canNext ? '#aaa' : COLORS.border, fontSize: '13px', padding: '6px 14px', cursor: pagination.canNext ? 'pointer' : 'not-allowed' }}>Next →</button>
          </div>
        </div>
      )}

      {selectedId && <UserDetailPanel userId={selectedId} onClose={() => setSelectedId(null)} onStatusChanged={refresh} />}
    </div>
  );
}
