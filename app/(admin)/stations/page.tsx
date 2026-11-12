import { Suspense } from 'react';
import { StationsView } from '@/features/stations/components/StationsView';

export default function StationsPage() {
  return (
    <Suspense fallback={null}>
      <StationsView />
    </Suspense>
  );
}
