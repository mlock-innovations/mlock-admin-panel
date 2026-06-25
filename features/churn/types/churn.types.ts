export interface OneTimeUser {
  user_id: string;
  full_name: string;
  phone_number: string;
  booking_date: string;
  station_name: string;
  final_amount_paise: number;
  days_since_booking: number;
}

export interface DormantWalletUser {
  user_id: string;
  full_name: string;
  phone_number: string;
  balance_paise: number;
  last_booking_date: string | null;
  days_inactive: number;
}

export interface PaymentDropoff {
  user_id: string;
  full_name: string;
  phone_number: string;
  failed_at: string;
  station_name: string;
  amount_paise: number;
  failure_reason: string | null;
}
