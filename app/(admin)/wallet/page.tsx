import { Suspense } from 'react';
import { WalletsView } from '@/features/wallet/components/WalletsView';

export default function WalletPage() {
  return (
    <Suspense fallback={null}>
      <WalletsView />
    </Suspense>
  );
}
