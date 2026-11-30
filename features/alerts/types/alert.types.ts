// Shapes returned by the backend alert routes (GET /admin-panel/alerts and /admin-panel/alerts/:id).

export interface AlertItem {
  id: string;
  alert_type: string;
  severity: string;
  category: string;
  status: string;
  title: string;
  description: string | null;
  resolution_notes: string | null;
  booking_id: string | null;
  payment_id: string | null;
  refund_id: string | null;
  locker_id: string | null;
  station_id: string | null;
  user_id: string | null;
  amount_paise: number | string | null;
  metadata: Record<string, unknown> | null;
  user_notified: boolean | null;
  user_notified_at: string | null;
  sla_deadline_at: string | null;
  sla_breached: boolean | null;
  assigned_to: string | null;
  acknowledged_at: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
  invoice_number: string | null;
  user_name: string | null;
  user_phone: string | null;
  station_name: string | null;
  locker_number: string | number | null;
}

export interface AlertPaymentInfo {
  id: string;
  status: string;
  amount_paise: number | string;
  razorpay_payment_id: string | null;
  razorpay_order_id: string | null;
}

export interface AlertRefundInfo {
  id: string;
  status: string;
  amount_paise: number | string;
  reason: string | null;
  razorpay_refund_id: string | null;
  processed_at: string | null;
  created_at: string;
  method?: string | null;
  /** The wallet refund that replaced this failed refund, if any. */
  replaced_by_refund_id?: string | null;
  replaced_by_amount_paise?: number | string | null;
  replaced_by_created_at?: string | null;
}

export interface AlertDetail {
  alert: AlertItem;
  payment: AlertPaymentInfo | null;
  refund: AlertRefundInfo | null;
}
