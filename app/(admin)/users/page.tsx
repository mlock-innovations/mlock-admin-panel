import { Suspense } from 'react';
import { UsersView } from '@/features/users/components/UsersView';

export default function UsersPage() {
  return (
    <Suspense fallback={null}>
      <UsersView />
    </Suspense>
  );
}
