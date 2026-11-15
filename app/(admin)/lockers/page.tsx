import { Suspense } from 'react';
import { LockersView } from '@/features/lockers/components/LockersView';

export default function LockersPage() {
  return (
    <Suspense fallback={null}>
      <LockersView />
    </Suspense>
  );
}
