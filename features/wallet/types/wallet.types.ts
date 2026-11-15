import type { LifecycleTraceEntry } from '@/types/common.types';

export interface WalletData {
  wallet: {
    id: string;
    balance_paise: number;
    is_locked: boolean;
    locked_reason: string | null;
    user_name: string;
    user_phone: string;
  };
  transactions: {
    id: string;
    type: string;
    amount_paise: number;
    balance_after_paise: number;
    description: string;
    created_at: string;
  }[];
  total: number;
  lifecycleTrace: LifecycleTraceEntry[];
}

// ── Outstanding charges (booking dues) ────────────────────────────────────────

export type BookingDueStatus = 'pending' | 'cleared' | 'waived';

export interface BookingDuePayment {
  id: string;
  amount_paise: number;
  payment_method: string;
  created_at: string;
}

export interface BookingDueWaiveInfo {
  waived_paise: number;
  reason: string;
  admin_name: string;
}

export interface BookingDueRow {
  id: string;
  booking_id: string;
  invoice_number: string;
  total_due_paise: number;
  amount_paid_paise: number;
  reason: string;
  status: BookingDueStatus;
  created_at: string;
  updated_at: string;
  cleared_at: string | null;
  waive: BookingDueWaiveInfo | null;
  payments: BookingDuePayment[];
}

export interface UserDuesData {
  dues: BookingDueRow[];
  pending_total_paise: number;
}
