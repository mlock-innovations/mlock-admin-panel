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
