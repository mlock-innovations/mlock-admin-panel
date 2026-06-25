'use client';

import { useState } from 'react';
import { useWallet } from '../hooks/useWallet';
import PageHeader from '@/components/layout/PageHeader';
import ErrorBanner from '@/components/shared/ErrorBanner';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import WalletViewComponent from '@/components/wallet/WalletView';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export function WalletView() {
  const { data, loading, error, lookup } = useWallet();
  const [query, setQuery] = useState('11111111-1111-1111-1111-111111111111');

  return (
    <div style={{ padding: '32px', maxWidth: '1200px' }}>
      <PageHeader title="Wallet" description="Look up any user wallet by user ID" />
      <div style={{ display: 'flex', gap: '12px', marginBottom: '32px', maxWidth: '500px' }}>
        <Input
          placeholder="Enter user ID (UUID)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') void lookup(query); }}
          style={{ background: '#161616', border: '1px solid #333', color: '#fff' }}
        />
        <Button onClick={() => void lookup(query)} disabled={loading}>
          {loading ? 'Loading...' : 'Look up'}
        </Button>
      </div>
      {error && <ErrorBanner message={error} />}
      {loading && <LoadingSpinner />}
      {!loading && data && <WalletViewComponent data={data} />}
    </div>
  );
}
