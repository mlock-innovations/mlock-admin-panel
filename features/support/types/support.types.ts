export interface Ticket {
  id: string;
  user_id: string | null;
  user_name: string | null;
  user_phone: string | null;
  booking_id: string | null;
  invoice_number: string | null;
  booking_status: string | null;
  subject: string;
  description: string;
  status: string;
  priority: string;
  assigned_to: string | null;
  assigned_to_name: string | null;
  resolution: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TicketListResponse {
  data: Ticket[];
  total: number;
}

export interface SupportFilters {
  status: string;
  priority: string;
}

export interface UpdateTicketPayload {
  status?: string;
  priority?: string;
  resolution?: string;
}

export const STATUSES = ['open', 'in_progress', 'resolved', 'closed'] as const;
export const PRIORITIES = ['low', 'normal', 'high', 'critical'] as const;

export const STATUS_BADGE_MAP: Record<string, 'active' | 'completed' | 'cancelled' | 'pending' | 'inactive'> = {
  open: 'pending', in_progress: 'active', resolved: 'completed', closed: 'inactive',
};

export const PRIORITY_COLORS: Record<string, { color: string; bg: string; border: string }> = {
  low:      { color: '#aaa',    bg: '#141414', border: '#2a2a2a' },
  normal:   { color: '#0071e3', bg: '#071420', border: '#0a2a4a' },
  high:     { color: '#ff9f0a', bg: '#141000', border: '#3a2800' },
  critical: { color: '#ff6b6b', bg: '#140707', border: '#3a1a1a' },
};
