export interface NotificationTemplate {
  id: string;
  name: string;
  title: string;
  body: string;
  subject?: string | null;
  channel: 'push' | 'sms' | 'email';
  category: 'operational' | 'marketing' | 'alert' | 'offer';
  created_at: string;
}

export interface CreateTemplateInput {
  name: string;
  title: string;
  body: string;
  subject?: string | null;
  channel: 'push' | 'sms' | 'email';
  category: 'operational' | 'marketing' | 'alert' | 'offer';
}

export const CATEGORY_COLORS: Record<string, { color: string; bg: string; border: string }> = {
  operational: { color: '#0071e3', bg: '#0a1420', border: '#0a2a4a' },
  marketing:   { color: '#bf5af2', bg: '#1a0a2a', border: '#3a1a4a' },
  alert:       { color: '#ff9f0a', bg: '#2a1a00', border: '#4a3000' },
  offer:       { color: '#30d158', bg: '#0a2a0a', border: '#1a4a1a' },
};
