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
