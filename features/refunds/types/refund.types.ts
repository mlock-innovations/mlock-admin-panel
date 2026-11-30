export interface Refund {
  id: string;
  booking_id: string;
  payment_id: string;
  invoice_number: string | null;
  amount_paise: number;
  reason: string;
  status: 'pending' | 'processed' | 'failed';
  initiated_by: string;
  /** Where the refund goes: 'razorpay' (original payment method) or 'wallet'. Older rows may not carry it. */
  method?: string | null;
  razorpay_refund_id: string | null;
  razorpay_payment_id: string | null;
  razorpay_order_id: string | null;
  processed_at: string | null;
  created_at: string;
  user_name: string | null;
  user_phone: string | null;
}

export interface RefundSummary {
  summary: Record<string, { count: number; total_paise: number }>;
  failed_refunds: Refund[];
}

export interface RefundListResponse {
  data: Refund[];
  total: number;
}

export interface RefundFilters {
  [key: string]: string;
  status: string;
  fromDate: string;
  toDate: string;
}
