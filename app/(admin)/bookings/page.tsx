// ─── Bookings Page ────────────────────────────────────────────────────────────
// This file's only job is to render the BookingsView feature component.
// All logic lives in features/bookings — never add logic directly to this file.

import { BookingsView } from '@/features/bookings/components/BookingsView';

export default function BookingsPage() {
  return <BookingsView />;
}
