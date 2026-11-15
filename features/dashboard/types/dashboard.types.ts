// A figure is null when the signed-in admin may not see it. The backend decides; the screen only hides what is null.
export interface DashboardStats {
  total_stations: number | null;
  total_lockers: number | null;
  occupied_lockers: number | null;
  active_bookings: number | null;
  revenue_today_paise: number | null;
  revenue_this_month_paise: number | null;
  new_users_today: number | null;
  total_users: number | null;
}

export interface LowBalanceUser {
  user_id: string;
  full_name: string;
  phone_number: string;
  balance_paise: number;
  invoice_number: string;
  scheduled_end: string;
}
