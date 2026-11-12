export const STATUSES = ['open', 'in_progress', 'resolved', 'closed'] as const;
export const PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;

export type TicketStatus = (typeof STATUSES)[number];
export type TicketPriority = (typeof PRIORITIES)[number];

export function isPriority(value: string): value is TicketPriority {
  return (PRIORITIES as readonly string[]).includes(value);
}

// One row of the list. The description is cut to its first 160 characters.
export interface TicketRow {
  id: string;
  subject: string;
  description_preview: string | null;
  status: string;
  priority: string;
  user_id: string | null;
  booking_id: string | null;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
  user_name: string | null;
  user_phone: string | null;
  invoice_number: string | null;
  assigned_to_name: string | null;
}

// One ticket in full, as the detail view needs it.
export interface Ticket {
  id: string;
  user_id: string | null;
  user_name: string | null;
  user_phone: string | null;
  booking_id: string | null;
  invoice_number: string | null;
  booking_status: string | null;
  booking_amount_paise: number | string | null;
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
  data: TicketRow[];
  total: number;
}

// The counts behind the summary row and the tab counts. "Active" means open or in progress.
export interface TicketSummary {
  open: number;
  in_progress: number;
  resolved: number;
  closed: number;
  unassigned: number;
  priority: { low: number; medium: number; high: number; urgent: number };
  oldest_active_at: string | null;
  resolved_30d: number;
  avg_resolution_minutes: number | null;
}

export interface UpdateTicketPayload {
  status?: TicketStatus;
  priority?: TicketPriority;
  /** A person's admin id, null to unassign, or "me" for the signed-in admin. */
  assignedTo?: string | null;
  resolution?: string;
}
