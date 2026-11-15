import type { WalletData } from '../types/wallet.types';
import { mergeTransactions } from './wallet-transactions';

// Load more: the next page of older transactions goes after the rows already on screen.
// Rows already shown are skipped (new transactions can arrive while the admin is browsing
// and push older ones down). Balance, total and log come from the newest response.
export function appendLedgerPage(current: WalletData, page: WalletData): WalletData {
  return {
    wallet: page.wallet,
    total: page.total,
    lifecycleTrace: page.lifecycleTrace,
    transactions: mergeTransactions(current.transactions, page.transactions),
  };
}

// Refresh after an action (such as a deduction): fresh rows go on top and the older rows
// the admin already loaded stay, so a refresh never throws away pages they scrolled through.
export function refreshLedger(current: WalletData, fresh: WalletData): WalletData {
  return {
    wallet: fresh.wallet,
    total: fresh.total,
    lifecycleTrace: fresh.lifecycleTrace,
    transactions: mergeTransactions(fresh.transactions, current.transactions),
  };
}
