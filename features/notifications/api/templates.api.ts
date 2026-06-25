import type { NotificationTemplate, CreateTemplateInput } from '../types/template.types';

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, options);
  if (res.status === 401) { window.location.href = '/login'; throw new Error('Unauthenticated'); }
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json() as Promise<T>;
}

export function fetchTemplates(): Promise<NotificationTemplate[]> {
  return fetchJson<NotificationTemplate[]>('/api/admin/notification-templates');
}

export function createTemplate(input: CreateTemplateInput): Promise<NotificationTemplate> {
  return fetchJson<NotificationTemplate>('/api/admin/notification-templates', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
}

export async function deleteTemplate(templateId: string): Promise<void> {
  const res = await fetch(`/api/admin/notification-templates/${templateId}`, { method: 'DELETE' });
  if (res.status === 401) { window.location.href = '/login'; throw new Error('Unauthenticated'); }
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
}
