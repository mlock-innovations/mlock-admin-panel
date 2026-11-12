import type { LifecycleTraceEntry } from '@/types/common.types';

export interface Payment {
  id: string;
  payment_type: 'booking' | 'wallet_topup';
  booking_id: string | null;
  user_id: string | null;
  invoice_number: string | null;
  amount_paise: number;
  currency: string;
  status: string;
  payment_method: string | null;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  failure_reason: string | null;
  captured_at: string | null;
  receipt_url: string | null;
  created_at: string;
  user_name: string | null;
  user_phone: string | null;
}

export interface Refund {
  id: string;
  amount_paise: number;
  reason: string;
  status: string;
  initiated_by: string;
  /** How the money went back: "razorpay" (original payment method) or "wallet". */
  method: string;
  wallet_transaction_id: string | null;
  razorpay_refund_id: string | null;
  processed_at: string | null;
  created_at: string;
}

export interface PaymentDetail {
  payment: Payment & { booking_status: string | null };
  refunds: Refund[];
  lifecycleTrace: LifecycleTraceEntry[];
}

export interface PaymentListResponse {
  data: Payment[];
  total: number;
}

export interface PaymentFilters {
  [key: string]: string;
  status: string;
  fromDate: string;
  toDate: string;
  search: string;
}
