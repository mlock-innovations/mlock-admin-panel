import type { BookingTimeBucket } from '@/types/common.types';
export type { BookingTimeBucket };

export interface ActiveUserBucket {
  bucket: string;
  active_users: number;
}

export interface EventTypeCount {
  event_type: string;
  count: number;
}

export interface UsageResponse {
  from: string;
  to: string;
  interval: 'day' | 'week' | 'month';
  activeUsers: ActiveUserBucket[];
  topEvents: EventTypeCount[];
}

export interface GlobalDistributionResponse {
  from: string;
  to: string;
  stationId: string | null;
  distribution: BookingTimeBucket[];
}

export interface StationRevenue {
  station_id: string;
  station_name: string;
  total_revenue_paise: number;
  payment_count: number;
}

export interface RevenueByStationResponse {
  from: string;
  to: string;
  stations: StationRevenue[];
}

export interface DailyBookingCount {
  date: string;
  booking_count: number;
}

export interface BookingCalendarResponse {
  year: number;
  month: number | null;
  stationId: string | null;
  days: DailyBookingCount[];
}
