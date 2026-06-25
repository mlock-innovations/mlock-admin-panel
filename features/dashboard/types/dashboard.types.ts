export interface DashboardStats {
  total_stations: number;
  total_lockers: number;
  occupied_lockers: number;
  active_bookings: number;
  revenue_today_paise: number;
  revenue_this_month_paise: number;
  new_users_today: number;
  total_users: number;
}

export interface LowBalanceUser {
  user_id: string;
  full_name: string;
  phone_number: string;
  balance_paise: number;
  invoice_number: string;
  scheduled_end: string;
}
