export interface User {
  id: string;
  full_name: string;
  phone_number: string;
  email: string | null;
  is_phone_verified: boolean;
  is_active: boolean;
  preferred_language: string;
  wallet_balance_paise: number;
  total_bookings: number;
  created_at: string;
}

export interface UserWallet {
  id: string;
  balance_paise: number;
  total_credited_paise: number;
  total_debited_paise: number;
  is_locked: boolean;
}

export interface UserBooking {
  id: string;
  invoice_number: string;
  station_name: string;
  locker_number: string;
  status: string;
  scheduled_start: string;
  final_amount_paise: number;
}

export interface UserDevice {
  id: string;
  platform: string;
  last_active_at: string;
}

export interface UserDetail {
  user: User;
  wallet: UserWallet | null;
  recentBookings: UserBooking[];
  devices: UserDevice[];
}

export interface UserListResponse {
  data: User[];
  total: number;
}

export interface UserFilters {
  [key: string]: string;
  search: string;
}
