export interface Notification {
  id: string;
  user_id: string;
  user_name: string | null;
  channel: string;
  title: string | null;
  body: string;
  status: string;
  read_at: string | null;
  sent_at: string | null;
  created_at: string;
}

export interface BroadcastForm {
  title: string;
  body: string;
  audience: 'all' | 'active_bookings' | 'specific';
  specificUserIds: string;
  subject: string;
  channel: 'push' | 'sms' | 'email';
}

export interface BroadcastPayload {
  title: string;
  body: string;
  channel: string;
  audience: string;
  userIds?: string[];
  subject?: string;
}

export const CHANNEL_COLORS: Record<string, { color: string; bg: string; border: string }> = {
  push:     { color: '#0071e3', bg: '#071420', border: '#0a2a4a' },
  sms:      { color: '#bf5af2', bg: '#140720', border: '#3a1a4a' },
  email:    { color: '#ff9f0a', bg: '#141000', border: '#3a2800' },
  whatsapp: { color: '#30d158', bg: '#071407', border: '#1a3a1a' },
};

export const STATUS_MAP: Record<string, 'active' | 'completed' | 'pending' | 'cancelled' | 'inactive'> = {
  sent: 'completed', delivered: 'completed', pending: 'pending',
  failed: 'cancelled', read: 'active',
};
