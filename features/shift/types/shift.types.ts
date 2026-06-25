export interface ShiftBookingSummary {
  total_today: number;
  completed_today: number;
  cancelled_today: number;
  active_now: number;
  overdue_now: number;
}

export interface ShiftRevenueSummary {
  revenue_today_paise: number;
  refunds_today_paise: number;
  refund_count_today: number;
  failed_refund_count: number;
}

export interface ShiftUserSummary {
  new_users_today: number;
}

export interface ShiftHardwareAlert {
  id: string;
  station_name: string;
  alert_type: string;
  severity: string;
  message: string;
  created_at: string;
}

export interface ShiftOverdueBooking {
  id: string;
  invoice_number: string;
  user_name: string;
  user_phone: string;
  station_name: string;
  locker_number: string;
  scheduled_end: string;
  minutes_overdue: number;
}

export interface ShiftStationSnapshot {
  station_id: string;
  station_name: string;
  bookings_today: number;
  active_now: number;
  total_lockers: number;
  occupied_lockers: number;
}

export interface ShiftHandoffReport {
  generated_at: string;
  bookings: ShiftBookingSummary;
  revenue: ShiftRevenueSummary;
  users: ShiftUserSummary;
  unacknowledged_alerts: ShiftHardwareAlert[];
  overdue_bookings: ShiftOverdueBooking[];
  station_snapshots: ShiftStationSnapshot[];
}
