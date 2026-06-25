import type { OneTimeUser, DormantWalletUser, PaymentDropoff } from '../types/churn.types';

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (res.status === 401) { window.location.href = '/login'; throw new Error('Unauthenticated'); }
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json() as Promise<T>;
}

export function fetchOneTimeUsers(): Promise<OneTimeUser[]> {
  return fetchJson<OneTimeUser[]>('/api/admin/churn/one-time-users');
}

export function fetchDormantWalletUsers(): Promise<DormantWalletUser[]> {
  return fetchJson<DormantWalletUser[]>('/api/admin/churn/dormant-wallets');
}

export function fetchPaymentDropoffs(): Promise<PaymentDropoff[]> {
  return fetchJson<PaymentDropoff[]>('/api/admin/churn/payment-dropoffs');
}
