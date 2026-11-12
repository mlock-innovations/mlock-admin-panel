// What the backend's revenue report sends. All money is in paise (whole numbers).
// Mirrors mlock-backend/src/modules/analytics/revenue-report.types.ts.

export type TimeUnit = 'minute' | 'hour' | 'day' | 'week' | 'month';

export type RevenueDimension = 'total' | 'time' | 'hour' | 'weekday' | 'weekday_hour' | 'time_hour' | 'station' | 'size' | 'locker' | 'station_size' | 'duration';

// One slice of bookings. A "paid" booking is completed or active.
//   billed = gross - discounts       net = billed - refunds (the figure the Dashboard shows)
//   lost   = billed value of bookings that were cancelled or expired
export interface BreakdownRow {
  key: string;
  label: string;
  bookings: number;
  completed: number;
  cancelled: number;
  expired: number;
  paid_bookings: number;
  gross_paise: number;
  discount_paise: number;
  billed_paise: number;
  refunded_paise: number;
  net_paise: number;
  wallet_paise: number;
  discounted_bookings: number;
  lost_paise: number;
  booked_minutes: number;
}

export interface SummaryResponse {
  from: string;
  to: string;
  previous_from: string;
  previous_to: string;
  interval: TimeUnit;
  current: BreakdownRow;
  previous: BreakdownRow;
  series: BreakdownRow[];
  previous_series: BreakdownRow[];
}

export interface BreakdownResponse {
  by: RevenueDimension;
  interval: TimeUnit;
  rows: BreakdownRow[];
}

export interface CustomerSummary {
  paying_users: number;
  new_users: number;
  returning_users: number;
  repeat_users: number;
  new_net_paise: number;
  returning_net_paise: number;
  user_days: number;
  window_days: number;
}

export interface CustomerPoint {
  key: string;
  paying_users: number;
  new_users: number;
  net_paise: number;
}

export interface CustomersResponse {
  interval: TimeUnit;
  current: CustomerSummary;
  previous: CustomerSummary;
  series: CustomerPoint[];
}

export interface PaymentMethodRow {
  method: string;
  payments: number;
  amount_paise: number;
}

export interface RefundRow {
  method: string;
  status: string;
  refunds: number;
  amount_paise: number;
}

export interface DueRow {
  status: string;
  dues: number;
  due_paise: number;
  paid_paise: number;
}

export interface StatusRow {
  status: string;
  bookings: number;
  billed_paise: number;
}

export interface CountAmount {
  payments: number;
  amount_paise: number;
}

export interface MoneyFlow {
  methods: PaymentMethodRow[];
  refunds: RefundRow[];
  extra_charges: CountAmount;
  dues: DueRow[];
  statuses: StatusRow[];
  abandoned: CountAmount;
}
