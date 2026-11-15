export interface Coupon {
  id: string;
  code: string;
  description: string | null;
  discount_type: 'flat' | 'percentage';
  discount_value: number;
  max_discount_paise: number | null;
  min_booking_paise: number;
  max_uses: number | null;
  max_uses_per_user: number;
  current_uses: number;
  is_active: boolean;
  valid_from: string;
  valid_until: string | null;
  created_at: string;
  unique_users: number;
  total_discount_paise: number;
}

export interface CreateCouponPayload {
  code: string;
  discountType: 'flat' | 'percentage';
  discountValue: number;
  minBookingPaise: number;
  maxUsesPerUser: number;
  validFrom: string;
  description?: string;
  maxDiscountPaise?: number;
  maxUses?: number;
  validUntil?: string;
}

export interface CreateCouponForm {
  code: string;
  description: string;
  discountType: 'flat' | 'percentage';
  discountValue: string;
  maxDiscountPaise: string;
  minBookingPaise: string;
  maxUses: string;
  maxUsesPerUser: string;
  validFrom: string;
  validUntil: string;
}

export interface CouponUsageRow {
  id: string;
  user_id: string;
  full_name: string | null;
  phone_number: string | null;
  email: string | null;
  booking_id: string;
  invoice_number: string;
  booking_status: string;
  discount_paise: number;
  final_amount_paise: number;
  used_at: string;
  user_use_count: number;
}

export interface CouponUsageResponse {
  coupon: Omit<Coupon, 'unique_users' | 'total_discount_paise'>;
  summary: { total_uses: number; unique_users: number; total_discount_paise: number };
  usages: CouponUsageRow[];
  pagination: { limit: number; offset: number };
}

export interface UserCouponRow {
  id: string;
  coupon_id: string;
  code: string;
  description: string | null;
  discount_type: 'flat' | 'percentage';
  discount_value: number;
  max_uses_per_user: number;
  booking_id: string;
  invoice_number: string;
  booking_status: string;
  discount_paise: number;
  used_at: string;
  times_used: number;
}

export interface UserCouponsResponse {
  summary: { total_redemptions: number; distinct_coupons: number; total_saved_paise: number };
  usages: UserCouponRow[];
}
