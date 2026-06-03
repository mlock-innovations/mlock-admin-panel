'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface WalletTransaction {
  id: string;
  type: string;
  amount_paise: number;
  balance_after_paise: number;
  description: string;
  created_at: string;
}

interface WalletData {
  wallet: {
    id: string;
    balance_paise: number;
    is_locked: boolean;
    locked_reason: string | null;
    user_name: string;
    user_phone: string;
  };
  transactions: WalletTransaction[];
  total: number;
}

interface WalletViewProps {
  data: WalletData;
}

function formatRupees(paise: number): string {
  return '₹' + (paise / 100).toLocaleString('en-IN', {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  });
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true,
  });
}

const TX_COLORS: Record<string, string> = {
  credit: '#30d158',
  credit_admin: '#30d158',
  topup: '#30d158',
  debit: '#ff6b6b',
  refund: '#0071e3',
};

export default function WalletView({ data }: WalletViewProps) {
  const { wallet, transactions } = data;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <Card style={{ background: '#161616', border: '1px solid #222' }}>
        <CardHeader>
          <CardTitle style={{ fontSize: '15px', fontWeight: '600', color: '#ffffff' }}>
            Wallet Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div style={{ display: 'flex', gap: '48px', flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontSize: '12px', color: '#666', marginBottom: '4px' }}>User</div>
              <div style={{ fontSize: '15px', fontWeight: '500', color: '#fff' }}>{wallet.user_name}</div>
              <div style={{ fontSize: '12px', color: '#555' }}>{wallet.user_phone}</div>
            </div>
            <div>
              <div style={{ fontSize: '12px', color: '#666', marginBottom: '4px' }}>Balance</div>
              <div style={{ fontSize: '28px', fontWeight: '700', color: '#30d158', letterSpacing: '-0.5px' }}>
                {formatRupees(wallet.balance_paise)}
              </div>
              <div style={{ fontSize: '11px', color: '#555' }}>of ₹2,000.00 limit</div>
            </div>
            <div>
              <div style={{ fontSize: '12px', color: '#666', marginBottom: '4px' }}>Status</div>
              <div style={{ fontSize: '14px', color: wallet.is_locked ? '#ff6b6b' : '#30d158', fontWeight: '500' }}>
                {wallet.is_locked ? `Locked — ${wallet.locked_reason}` : 'Active'}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card style={{ background: '#161616', border: '1px solid #222' }}>
        <CardHeader>
          <CardTitle style={{ fontSize: '15px', fontWeight: '600', color: '#ffffff' }}>
            Transaction History
          </CardTitle>
        </CardHeader>
        <CardContent style={{ padding: '0' }}>
          {transactions.length === 0 ? (
            <div style={{ color: '#555', fontSize: '13px', padding: '24px' }}>No transactions yet.</div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #222' }}>
                  {['Date', 'Type', 'Amount', 'Balance After', 'Description'].map((h) => (
                    <th key={h} style={{
                      padding: '10px 16px', textAlign: 'left',
                      color: '#666', fontWeight: '500', whiteSpace: 'nowrap',
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr key={tx.id} style={{ borderBottom: '1px solid #1a1a1a' }}>
                    <td style={{ padding: '12px 16px', color: '#aaa', whiteSpace: 'nowrap' }}>
                      {formatDate(tx.created_at)}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{
                        fontSize: '11px', fontWeight: '500',
                        color: TX_COLORS[tx.type] ?? '#888',
                        textTransform: 'uppercase', letterSpacing: '0.5px',
                      }}>
                        {tx.type.replace('_', ' ')}
                      </span>
                    </td>
                    <td style={{
                      padding: '12px 16px', fontWeight: '600',
                      color: TX_COLORS[tx.type] ?? '#aaa',
                    }}>
                      {tx.type.startsWith('debit') ? '-' : '+'}{formatRupees(tx.amount_paise)}
                    </td>
                    <td style={{ padding: '12px 16px', color: '#aaa' }}>
                      {formatRupees(tx.balance_after_paise)}
                    </td>
                    <td style={{ padding: '12px 16px', color: '#666', fontSize: '12px' }}>
                      {tx.description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
