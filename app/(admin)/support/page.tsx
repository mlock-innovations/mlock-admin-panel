import { Suspense } from 'react';
import { SupportView } from '@/features/support/components/SupportView';

// The view keeps the open ticket in the address bar, which needs a Suspense boundary.
export default function SupportPage() {
  return (
    <Suspense fallback={null}>
      <SupportView />
    </Suspense>
  );
}
