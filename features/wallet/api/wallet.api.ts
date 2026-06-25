import type { WalletData } from '../types/wallet.types';

export async function fetchWallet(userId: string): Promise<WalletData> {
  const res = await fetch(`/api/admin/wallet/${userId}`);
  if (!res.ok) throw new Error('Wallet not found for this user ID');
  return res.json() as Promise<WalletData>;
}
