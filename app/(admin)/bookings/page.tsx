// ─── Bookings Page ────────────────────────────────────────────────────────────
// This file's only job is to render the BookingsView feature component.
// All logic lives in features/bookings — never add logic directly to this file.
// The view keeps the open booking in the URL, which needs a Suspense boundary.

import { Suspense } from 'react';
import { BookingsView } from '@/features/bookings/components/BookingsView';

export default function BookingsPage() {
  return (
    <Suspense fallback={null}>
      <BookingsView />
    </Suspense>
  );
}
