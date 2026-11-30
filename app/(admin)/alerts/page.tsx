import { Suspense } from 'react';
import { AlertsListView } from '@/features/alerts/components/AlertsListView';

export default function AlertsPage() {
  return (
    <Suspense fallback={null}>
      <AlertsListView />
    </Suspense>
  );
}
