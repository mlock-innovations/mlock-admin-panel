import { Suspense } from 'react';
import { CouponsView } from '@/features/coupons/components/CouponsView';

export default function CouponsPage() {
  return (
    <Suspense fallback={null}>
      <CouponsView />
    </Suspense>
  );
}
