export interface User {
  id: string;
  full_name: string;
  phone_number: string;
  email: string | null;
  email_verified_at?: string | null;
  is_phone_verified: boolean;
  has_pin?: boolean;
  storage_pin_is_temporary?: boolean;
  is_active: boolean;
  preferred_language: string;
  wallet_balance_paise: number;
  total_bookings: number;
  created_at: string;
  last_active_at?: string | null;
  last_login_at?: string | null;
  /** True for the demo account used for app store review. Sent by the server, never guessed. */
  is_demo?: boolean | null;
  /** When set, the customer asked to delete the account and it is permanently deleted on this date. Sent by the server. */
  deletion_scheduled_for?: string | null;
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
  /** '' = everyone, 'active' or 'suspended'. */
  status: string;
  /** '' = no segment, otherwise one of the segment names the backend accepts (e.g. 'never_booked'). */
  segment: string;
}

export interface ResetStoragePinResult {
  userId: string;
  temporaryPin: string;
  openPhoneBookingIds: string[];
}
