import type { BillingSettings, BillingSettingsData, CreateRulePayload, PricingData, UpdateRulePayload } from '../types/pricing.types';

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.status === 401) { window.location.href = '/login'; throw new Error('Unauthenticated'); }
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { error?: string };
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

const JSON_HEADERS = { 'Content-Type': 'application/json' };

export async function fetchPricing(): Promise<PricingData> {
  const res = await fetch('/api/admin/pricing', { cache: 'no-store' });
  return handleResponse<PricingData>(res);
}

export async function createRule(payload: CreateRulePayload): Promise<void> {
  const res = await fetch('/api/admin/pricing/rules', {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify(payload),
  });
  await handleResponse<unknown>(res);
}

export async function updateRule(ruleId: string, payload: UpdateRulePayload): Promise<void> {
  const res = await fetch(`/api/admin/pricing/rules/${ruleId}`, {
    method: 'PUT',
    headers: JSON_HEADERS,
    body: JSON.stringify(payload),
  });
  await handleResponse<unknown>(res);
}

export async function fetchBillingSettings(): Promise<BillingSettingsData> {
  const res = await fetch('/api/admin/pricing/settings', { cache: 'no-store' });
  return handleResponse<BillingSettingsData>(res);
}

export async function saveBillingSettings(payload: Partial<BillingSettings>): Promise<void> {
  const res = await fetch('/api/admin/pricing/settings', {
    method: 'PUT',
    headers: JSON_HEADERS,
    body: JSON.stringify(payload),
  });
  await handleResponse<unknown>(res);
}
