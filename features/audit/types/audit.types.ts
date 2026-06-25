export interface AuditEntry {
  id: string;
  admin_id: string;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  before_data: Record<string, unknown> | null;
  after_data: Record<string, unknown> | null;
  ip_address: string | null;
  created_at: string;
  admin_name?: string;
}

export interface AuditListResponse {
  data: AuditEntry[];
  total: number;
}

export const ENTITY_TYPES = [
  'booking', 'user', 'station', 'locker',
  'coupon', 'support_ticket', 'hardware_alert',
] as const;

export const ACTION_COLORS: Record<string, string> = {
  CREATE:     '#30d158',
  UPDATE:     '#0071e3',
  DELETE:     '#ff6b6b',
  DEACTIVATE: '#ff6b6b',
  REACTIVATE: '#30d158',
  CANCEL:     '#ff6b6b',
  ACKNOWLEDGE:'#bf5af2',
};

export function getActionColor(action: string): string {
  for (const [key, color] of Object.entries(ACTION_COLORS)) {
    if (action.startsWith(key)) return color;
  }
  return '#ff9f0a';
}
