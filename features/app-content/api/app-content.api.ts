import type { AppContent, AppFaq, AppSettings, FaqPayload, VersionPolicy } from '../types/app-content.types';

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.status === 401) { window.location.href = '/login'; throw new Error('Unauthenticated'); }
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { error?: string };
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

const JSON_HEADERS = { 'Content-Type': 'application/json' };

export async function fetchAppContent(): Promise<AppContent> {
  const res = await fetch('/api/admin/app-content', { cache: 'no-store' });
  return handleResponse<AppContent>(res);
}

export async function saveSettings(payload: Partial<AppSettings>): Promise<void> {
  const res = await fetch('/api/admin/app-content/settings', {
    method: 'PUT',
    headers: JSON_HEADERS,
    body: JSON.stringify(payload),
  });
  await handleResponse<unknown>(res);
}

export async function createFaq(payload: FaqPayload): Promise<void> {
  const res = await fetch('/api/admin/app-content/faqs', {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify(payload),
  });
  await handleResponse<unknown>(res);
}

export async function updateFaq(faqId: string, payload: FaqPayload): Promise<void> {
  const res = await fetch(`/api/admin/app-content/faqs/${faqId}`, {
    method: 'PUT',
    headers: JSON_HEADERS,
    body: JSON.stringify(payload),
  });
  await handleResponse<unknown>(res);
}

export async function deleteFaq(faqId: string): Promise<void> {
  const res = await fetch(`/api/admin/app-content/faqs/${faqId}`, { method: 'DELETE' });
  await handleResponse<unknown>(res);
}

export async function reorderFaqs(ids: string[]): Promise<{ faqs: AppFaq[] }> {
  const res = await fetch('/api/admin/app-content/faq-order', {
    method: 'PUT',
    headers: JSON_HEADERS,
    body: JSON.stringify({ ids }),
  });
  return handleResponse<{ faqs: AppFaq[] }>(res);
}

export async function saveVersionPolicy(payload: VersionPolicy): Promise<void> {
  const res = await fetch('/api/admin/app-content/version-policy', {
    method: 'PUT',
    headers: JSON_HEADERS,
    body: JSON.stringify(payload),
  });
  await handleResponse<unknown>(res);
}
