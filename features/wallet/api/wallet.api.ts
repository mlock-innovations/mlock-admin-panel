import type { WalletData, UserDuesData } from '../types/wallet.types';
import { WalletNotFoundError } from '../lib/wallet-errors';
import { WALLET_PAGE_SIZE, buildPageQuery } from '../lib/wallet-paging';

export async function fetchWallet(userId: string): Promise<WalletData> {
  const res = await fetch(`/api/admin/wallet/${userId}`);
  if (!res.ok) throw new Error('Wallet not found for this user ID');
  return res.json() as Promise<WalletData>;
}

// One page of a user's wallet. `offset` is how many transactions are already on screen.
export async function fetchWalletPage(userId: string, offset: number, limit: number = WALLET_PAGE_SIZE): Promise<WalletData> {
  const query = buildPageQuery(String(limit), String(offset));
  const res = await fetch(`/api/admin/wallet/${encodeURIComponent(userId)}${query}`, { cache: 'no-store' });
  if (res.status === 401) {
    window.location.href = '/login';
    throw new Error('Unauthenticated');
  }
  const body = (await res.json().catch(() => ({}))) as { error?: string } & Partial<WalletData>;
  if (res.status === 404) throw new WalletNotFoundError();
  if (!res.ok) {
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
  return body as WalletData;
}

export interface DeductWalletPayload {
  amountPaise: number;
  reason: string;
}

export interface DeductWalletResult {
  newBalancePaise: number;
  debitedPaise: number;
}

export async function deductFromWallet(userId: string, payload: DeductWalletPayload): Promise<DeductWalletResult> {
  const res = await fetch(`/api/admin/wallet/${userId}/debit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (res.status === 401) {
    window.location.href = '/login';
    throw new Error('Unauthenticated');
  }
  const body = (await res.json().catch(() => ({}))) as { error?: string } & Partial<DeductWalletResult>;
  if (!res.ok) throw new Error(body.error ?? `Request failed: ${res.status}`);
  return { newBalancePaise: body.newBalancePaise ?? 0, debitedPaise: body.debitedPaise ?? 0 };
}

export async function fetchUserDues(userId: string): Promise<UserDuesData> {
  const res = await fetch(`/api/admin/wallet/${userId}/dues`, { cache: 'no-store' });
  if (res.status === 401) {
    window.location.href = '/login';
    throw new Error('Unauthenticated');
  }
  const body = (await res.json().catch(() => ({}))) as { error?: string } & Partial<UserDuesData>;
  if (!res.ok) throw new Error(body.error ?? `Request failed: ${res.status}`);
  return { dues: body.dues ?? [], pending_total_paise: body.pending_total_paise ?? 0 };
}

export async function waiveBookingDue(dueId: string, reason: string): Promise<void> {
  const res = await fetch(`/api/admin/wallet/dues/${dueId}/waive`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason }),
  });
  if (res.status === 401) {
    window.location.href = '/login';
    throw new Error('Unauthenticated');
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
}

export interface CreditWalletPayload {
  amountPaise: number;
  reason: string;
}

export interface CreditWalletResult {
  /** The balance after the credit, or null when the server did not report it. */
  newBalancePaise: number | null;
}

export async function creditWallet(userId: string, payload: CreditWalletPayload): Promise<CreditWalletResult> {
  const res = await fetch(`/api/admin/wallet/${userId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (res.status === 401) {
    window.location.href = '/login';
    throw new Error('Unauthenticated');
  }
  const body = (await res.json().catch(() => ({}))) as { error?: string; newBalancePaise?: number };
  if (!res.ok) throw new Error(body.error ?? `Request failed: ${res.status}`);
  return { newBalancePaise: typeof body.newBalancePaise === 'number' ? body.newBalancePaise : null };
}
