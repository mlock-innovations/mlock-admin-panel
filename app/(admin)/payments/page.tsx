import { Suspense } from 'react';
import { PaymentsView } from '@/features/payments/components/PaymentsView';

export default function PaymentsPage() {
  return (
    <Suspense fallback={null}>
      <PaymentsView />
    </Suspense>
  );
}
