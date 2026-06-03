'use client';

import { useState } from 'react';
import PageHeader from '@/components/layout/PageHeader';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorBanner from '@/components/shared/ErrorBanner';
import WalletView from '@/components/wallet/WalletView';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

interface WalletData {
  wallet: {
    id: string;
    balance_paise: number;
    is_locked: boolean;
    locked_reason: string | null;
    user_name: string;
    user_phone: string;
  };
  transactions: {
    id: string;
    type: string;
    amount_paise: number;
    balance_after_paise: number;
    description: string;
    created_at: string;
  }[];
  total: number;
}

export default function WalletPage() {
  const [userId, setUserId] = useState('11111111-1111-1111-1111-111111111111');
  const [query, setQuery] = useState('11111111-1111-1111-1111-111111111111');
  const [data, setData] = useState<WalletData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSearch() {
    if (!query.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/admin/wallet/${query.trim()}`);
      if (!res.ok) throw new Error('Wallet not found for this user ID');
      const json = await res.json();
      setData(json);
      setUserId(query.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load wallet');
      setData(null);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ padding: '32px', maxWidth: '1200px' }}>
      <PageHeader
        title="Wallet"
        description="Look up any user wallet by user ID"
      />

      <div style={{ display: 'flex', gap: '12px', marginBottom: '32px', maxWidth: '500px' }}>
        <Input
          placeholder="Enter user ID (UUID)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          style={{ background: '#161616', border: '1px solid #333', color: '#fff' }}
        />
        <Button onClick={handleSearch} disabled={loading}>
          {loading ? 'Loading...' : 'Look up'}
        </Button>
      </div>

      {error && <ErrorBanner message={error} />}
      {loading && <LoadingSpinner />}
      {!loading && data && <WalletView data={data} />}
    </div>
  );
}
