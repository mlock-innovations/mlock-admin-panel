import { Suspense } from 'react';
import { RefundsListView } from '@/features/refunds/components/RefundsListView';

export default function RefundsPage() {
  return (
    <Suspense fallback={null}>
      <RefundsListView />
    </Suspense>
  );
}
