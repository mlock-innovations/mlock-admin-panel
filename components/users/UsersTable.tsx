'use client';

import StatusBadge from '@/components/shared/StatusBadge';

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

interface UsersTableProps {
  users: User[];
}

function formatRupees(paise: number): string {
  return '₹' + (paise / 100).toLocaleString('en-IN', {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  });
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
  });
}

export default function UsersTable({ users }: UsersTableProps) {
  if (users.length === 0) {
    return <div style={{ color: '#555', fontSize: '14px', padding: '32px 0' }}>No users found.</div>;
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid #222' }}>
            {['User', 'Phone', 'Wallet Balance', 'Bookings', 'Joined', 'Status'].map((h) => (
              <th key={h} style={{
                padding: '10px 12px', textAlign: 'left',
                color: '#666', fontWeight: '500', whiteSpace: 'nowrap',
              }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} style={{ borderBottom: '1px solid #1a1a1a' }}>
              <td style={{ padding: '12px' }}>
                <div style={{ color: '#ffffff', fontWeight: '500' }}>{u.full_name}</div>
                {u.email && (
                  <div style={{ fontSize: '11px', color: '#555', marginTop: '2px' }}>{u.email}</div>
                )}
              </td>
              <td style={{ padding: '12px', color: '#aaa', fontFamily: 'monospace' }}>
                {u.phone_number}
                {u.is_phone_verified && (
                  <span style={{ fontSize: '10px', color: '#30d158', marginLeft: '6px' }}>✓</span>
                )}
              </td>
              <td style={{ padding: '12px', color: '#aaa' }}>
                {formatRupees(u.wallet_balance_paise)}
              </td>
              <td style={{ padding: '12px', color: '#aaa' }}>
                {u.total_bookings}
              </td>
              <td style={{ padding: '12px', color: '#aaa', whiteSpace: 'nowrap' }}>
                {formatDate(u.created_at)}
              </td>
              <td style={{ padding: '12px' }}>
                <StatusBadge
                  status={u.is_active ? 'active' : 'inactive'}
                  label={u.is_active ? 'active' : 'suspended'}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
