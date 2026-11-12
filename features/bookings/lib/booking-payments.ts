import type { BookingPayment } from '../types/booking.types';

const TYPE_LABEL: Record<string, string> = {
  booking: 'Razorpay',
  overtime: 'Overtime',
};

// The row label for one Razorpay payment on a booking, e.g. "Razorpay · captured".
export function paymentRowLabel(payment: Pick<BookingPayment, 'payment_type' | 'status'>): string {
  const base = TYPE_LABEL[payment.payment_type] ?? TYPE_LABEL['booking'];
  return payment.status ? `${base} \u00b7 ${payment.status}` : base;
}
