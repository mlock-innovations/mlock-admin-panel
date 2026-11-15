// Plain-words meanings of the business terms on the Revenue page. The page shows these as hover hints and as a glossary.

export interface GlossaryEntry {
  term: string;
  meaning: string;
}

export const GLOSSARY: readonly GlossaryEntry[] = [
  { term: 'Gross booking value', meaning: 'What customers would pay for the bookings before any discount is taken off.' },
  { term: 'Discounts', meaning: 'Money taken off bookings by coupons. It reduces what customers are charged.' },
  { term: 'Billed amount', meaning: 'Gross booking value minus discounts: what customers were actually charged.' },
  { term: 'Refunds', meaning: 'Billed money that went back to customers. Only refunds that finished processing are counted.' },
  { term: 'Net revenue', meaning: 'Billed amount minus refunds. This is the same revenue figure the Dashboard shows.' },
  { term: 'Paid booking', meaning: 'A booking that is completed or still active. Cancelled and expired bookings are not paid bookings.' },
  { term: 'Average booking value', meaning: 'Net revenue divided by the number of paid bookings: what a typical booking earns.' },
  { term: 'Revenue per booked hour', meaning: 'Net revenue divided by the hours of locker time sold: what one hour of a locker earns.' },
  { term: 'Refund rate', meaning: 'Refunds as a share of the billed amount. A rising rate means more money is going back.' },
  { term: 'Discount rate', meaning: 'Discounts as a share of gross booking value: how much of the price is given away.' },
  { term: 'Cancellation rate', meaning: 'Cancelled and expired bookings as a share of all bookings made in the period.' },
  { term: 'Lost revenue', meaning: 'The billed value of cancelled and expired bookings: money expected but never earned.' },
  { term: 'Previous period', meaning: 'The period of the same length right before the chosen one, used for every comparison.' },
  { term: 'Running total', meaning: 'Revenue added up from the start of the period, so you can see how fast it builds.' },
  { term: 'Footfall', meaning: 'How many bookings were started in a period. It shows how busy the stations are, whether or not the bookings were paid.' },
  { term: 'Peak hour', meaning: 'The hour of the day with the most revenue or the most bookings across the chosen dates.' },
  { term: 'Busiest window', meaning: 'The run of consecutive hours with the most bookings, and its share of all bookings.' },
  { term: 'Booking length', meaning: 'How long a locker was booked for. Averages only count paid bookings.' },
  { term: 'Heatmap', meaning: 'A grid of weekday against hour of the day. Darker squares are busier.' },
  { term: 'Typical day', meaning: 'The average for one day of that weekday: all matching days in the period added up, then divided by how many there were. It lets 7, 30 and 90 days be compared fairly.' },
];

export function meaningOf(term: string): string {
  return GLOSSARY.find((entry) => entry.term === term)?.meaning ?? '';
}
