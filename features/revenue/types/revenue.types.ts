export interface RevenueBucket {
  bucket: string;
  total_bookings: number;
  total_revenue_paise: number;
  completed_bookings: number;
  cancelled_bookings: number;
}

export interface RevenueData {
  buckets: RevenueBucket[];
  summary: {
    total_revenue_paise: number;
    total_bookings: number;
    from: string;
    to: string;
    interval: string;
  };
}

export interface RevenueFilters {
  interval: string;
  fromDate: string;
  toDate: string;
}

export const PRESET_RANGES = [
  { label: '7d', days: 7 },
  { label: '30d', days: 30 },
  { label: '90d', days: 90 },
] as const;

export const INTERVALS = [
  { value: '1 hour',  label: 'Hourly' },
  { value: '1 day',   label: 'Daily' },
  { value: '1 week',  label: 'Weekly' },
  { value: '1 month', label: 'Monthly' },
] as const;
