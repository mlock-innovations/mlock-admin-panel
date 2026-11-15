import { Suspense } from 'react';
import { NotificationsView } from '@/features/notifications/components/NotificationsView';

export default function NotificationsPage() {
  return (
    <Suspense fallback={null}>
      <NotificationsView />
    </Suspense>
  );
}
